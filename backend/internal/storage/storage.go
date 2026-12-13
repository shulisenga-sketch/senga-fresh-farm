package storage

import (
	"bytes"
	"crypto/rand"
	"crypto/sha1"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/config"
)

const MaxImageBytes int64 = 5 * 1024 * 1024

type Service struct {
	cfg    config.StorageConfig
	client *http.Client
}

func New(cfg config.StorageConfig) *Service {
	return &Service{
		cfg: cfg,
		client: &http.Client{
			Timeout: 45 * time.Second,
		},
	}
}

func (s *Service) Validate(file *multipart.FileHeader) error {
	if file.Size <= 0 {
		return fmt.Errorf("the image file is empty")
	}
	if file.Size > MaxImageBytes {
		return fmt.Errorf("image must be 5 MB or smaller")
	}
	src, err := file.Open()
	if err != nil {
		return fmt.Errorf("could not read the image")
	}
	defer src.Close()

	head := make([]byte, 512)
	n, err := src.Read(head)
	if err != nil && err != io.EOF {
		return fmt.Errorf("could not inspect the image")
	}
	contentType := http.DetectContentType(head[:n])
	allowed := map[string]bool{
		"image/jpeg": true,
		"image/png":  true,
		"image/webp": true,
		"image/gif":  true,
	}
	if !allowed[contentType] {
		return fmt.Errorf("only JPEG, PNG, WEBP or GIF images are allowed")
	}
	return nil
}

func (s *Service) Upload(file *multipart.FileHeader) (string, error) {
	if err := s.Validate(file); err != nil {
		return "", err
	}
	switch strings.ToLower(s.cfg.Provider) {
	case "cloudinary":
		return s.uploadCloudinary(file)
	case "", "local":
		return s.uploadLocal(file)
	default:
		return "", fmt.Errorf("unsupported image storage provider %q", s.cfg.Provider)
	}
}

func (s *Service) uploadLocal(file *multipart.FileHeader) (string, error) {
	src, err := file.Open()
	if err != nil {
		return "", err
	}
	defer src.Close()

	head := make([]byte, 512)
	n, _ := src.Read(head)
	ext := extensionFor(http.DetectContentType(head[:n]))
	if _, err := src.Seek(0, io.SeekStart); err != nil {
		return "", err
	}

	dir := filepath.Join("uploads", "images")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return "", err
	}
	token, err := randomToken(10)
	if err != nil {
		return "", fmt.Errorf("could not generate an upload name: %w", err)
	}
	name := fmt.Sprintf("%d-%s%s", time.Now().UnixNano(), token, ext)
	path := filepath.Join(dir, name)
	dst, err := os.Create(path)
	if err != nil {
		return "", err
	}
	defer dst.Close()
	written, err := io.Copy(dst, io.LimitReader(src, MaxImageBytes+1))
	if err != nil {
		_ = os.Remove(path)
		return "", err
	}
	if written > MaxImageBytes {
		_ = os.Remove(path)
		return "", fmt.Errorf("image must be 5 MB or smaller")
	}
	return strings.TrimRight(s.cfg.PublicBase, "/") + "/uploads/images/" + name, nil
}

func (s *Service) uploadCloudinary(file *multipart.FileHeader) (string, error) {
	if s.cfg.CloudName == "" || s.cfg.APIKey == "" || s.cfg.APISecret == "" {
		return "", fmt.Errorf("Cloudinary is selected but credentials are not configured")
	}
	src, err := file.Open()
	if err != nil {
		return "", err
	}
	defer src.Close()

	var body bytes.Buffer
	writer := multipart.NewWriter(&body)
	timestamp := fmt.Sprintf("%d", time.Now().Unix())
	folder := s.cfg.Folder
	if folder == "" {
		folder = "senga-fresh-farm"
	}
	signatureBase := fmt.Sprintf("folder=%s&timestamp=%s", folder, timestamp)
	sum := sha1.Sum([]byte(signatureBase + s.cfg.APISecret))
	signature := hex.EncodeToString(sum[:])

	if err := writer.WriteField("api_key", s.cfg.APIKey); err != nil {
		return "", err
	}
	if err := writer.WriteField("timestamp", timestamp); err != nil {
		return "", err
	}
	if err := writer.WriteField("folder", folder); err != nil {
		return "", err
	}
	if err := writer.WriteField("signature", signature); err != nil {
		return "", err
	}
	part, err := writer.CreateFormFile("file", file.Filename)
	if err != nil {
		return "", err
	}
	if _, err := io.Copy(part, src); err != nil {
		return "", err
	}
	if err := writer.Close(); err != nil {
		return "", err
	}

	endpoint := fmt.Sprintf("https://api.cloudinary.com/v1_1/%s/image/upload", s.cfg.CloudName)
	req, err := http.NewRequest(http.MethodPost, endpoint, &body)
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", writer.FormDataContentType())
	resp, err := s.client.Do(req)
	if err != nil {
		return "", fmt.Errorf("upload to Cloudinary: %w", err)
	}
	defer resp.Body.Close()
	respBody, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return "", fmt.Errorf("Cloudinary rejected the upload (status %d)", resp.StatusCode)
	}
	var parsed struct {
		SecureURL string `json:"secure_url"`
		URL       string `json:"url"`
	}
	if err := json.Unmarshal(respBody, &parsed); err != nil {
		return "", fmt.Errorf("could not read Cloudinary response")
	}
	if parsed.SecureURL == "" {
		parsed.SecureURL = parsed.URL
	}
	if parsed.SecureURL == "" {
		return "", fmt.Errorf("Cloudinary did not return an image URL")
	}
	return parsed.SecureURL, nil
}

func extensionFor(contentType string) string {
	switch contentType {
	case "image/png":
		return ".png"
	case "image/webp":
		return ".webp"
	case "image/gif":
		return ".gif"
	default:
		return ".jpg"
	}
}

func randomToken(length int) (string, error) {
	const chars = "abcdefghijklmnopqrstuvwxyz0123456789"
	raw := make([]byte, length)
	if _, err := rand.Read(raw); err != nil {
		return "", err
	}
	b := make([]byte, length)
	for i := range b {
		b[i] = chars[int(raw[i])%len(chars)]
	}
	return string(b), nil
}
