package config

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/joho/godotenv"
)

type Config struct {
	AppEnv             string
	Port               string
	DBHost             string
	DBPort             string
	DBUser             string
	DBPassword         string
	DBName             string
	DBTLS              string
	JWTSecret          string
	JWTExpiry          time.Duration
	CORSAllowedOrigins []string
	Storage            StorageConfig
	PublicBaseURL      string
	TrustedProxies     []string
	AutoMigrate        bool
}

type StorageConfig struct {
	Provider   string `json:"provider"`
	CloudName  string `json:"cloud_name"`
	APIKey     string `json:"api_key"`
	APISecret  string `json:"api_secret"`
	PublicBase string `json:"public_base_url"`
	Folder     string `json:"folder"`
}

func Load() (*Config, error) {
	_ = godotenv.Load(".env")
	_ = godotenv.Load("../.env")

	cfg := &Config{
		AppEnv:             env("APP_ENV", "development"),
		Port:               env("PORT", "8080"),
		DBHost:             env("DB_HOST", "127.0.0.1"),
		DBPort:             env("DB_PORT", "3306"),
		DBUser:             env("DB_USER", "root"),
		DBPassword:         env("DB_PASSWORD", ""),
		DBName:             env("DB_NAME", "senga_fresh_farm"),
		DBTLS:              env("DB_TLS", ""),
		JWTSecret:          env("JWT_SECRET", ""),
		CORSAllowedOrigins: splitCSV(env("CORS_ALLOWED_ORIGINS", "http://localhost:5173")),
		PublicBaseURL:      strings.TrimRight(env("PUBLIC_BASE_URL", "http://localhost:8080"), "/"),
		TrustedProxies:     splitCSV(env("TRUSTED_PROXIES", "127.0.0.1")),
		AutoMigrate:        envBool("AUTO_MIGRATE", false),
	}

	hours, _ := strconv.Atoi(env("JWT_EXPIRY_HOURS", "12"))
	if hours < 1 {
		hours = 1
	}
	cfg.JWTExpiry = time.Duration(hours) * time.Hour

	// Managed MySQL providers commonly expose a single connection URL. Accept it
	// in addition to the discrete DB_* variables used for local development.
	if raw := env("DATABASE_URL", env("MYSQL_URL", "")); raw != "" {
		if err := applyDatabaseURL(cfg, raw); err != nil {
			return nil, err
		}
	}

	if cfg.JWTSecret == "" {
		return nil, errors.New("JWT_SECRET is required")
	}
	if len(cfg.JWTSecret) < 32 {
		return nil, errors.New("JWT_SECRET must be at least 32 characters long")
	}
	if cfg.DBName == "" {
		return nil, errors.New("DB_NAME is required")
	}

	storage := StorageConfig{
		Provider:   env("IMAGE_STORAGE_PROVIDER", "local"),
		CloudName:  env("CLOUDINARY_CLOUD_NAME", ""),
		APIKey:     env("CLOUDINARY_API_KEY", ""),
		APISecret:  env("CLOUDINARY_API_SECRET", ""),
		PublicBase: cfg.PublicBaseURL,
		Folder:     env("IMAGE_STORAGE_FOLDER", "senga-fresh-farm"),
	}
	if raw := env("IMAGE_STORAGE_CONFIGURATION", ""); raw != "" {
		if err := json.Unmarshal([]byte(raw), &storage); err != nil {
			return nil, fmt.Errorf("invalid IMAGE_STORAGE_CONFIGURATION JSON: %w", err)
		}
		if storage.PublicBase == "" {
			storage.PublicBase = cfg.PublicBaseURL
		}
		if storage.Folder == "" {
			storage.Folder = "senga-fresh-farm"
		}
	}
	cfg.Storage = storage

	return cfg, nil
}

func (c *Config) IsProduction() bool {
	return strings.EqualFold(c.AppEnv, "production")
}

func (c *Config) DSN() string {
	dsn := fmt.Sprintf(
		"%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&collation=utf8mb4_unicode_ci&parseTime=True&loc=UTC&timeout=10s&readTimeout=20s&writeTimeout=20s&multiStatements=false",
		c.DBUser, c.DBPassword, c.DBHost, c.DBPort, c.DBName,
	)
	if c.DBTLS != "" {
		dsn += "&tls=" + url.QueryEscape(c.DBTLS)
	}
	return dsn
}

func applyDatabaseURL(cfg *Config, raw string) error {
	parsed, err := url.Parse(raw)
	if err != nil {
		return fmt.Errorf("invalid DATABASE_URL: %w", err)
	}
	switch strings.ToLower(parsed.Scheme) {
	case "mysql", "mariadb":
	default:
		return fmt.Errorf("DATABASE_URL must use the mysql:// scheme")
	}
	if parsed.Hostname() != "" {
		cfg.DBHost = parsed.Hostname()
	}
	if parsed.Port() != "" {
		cfg.DBPort = parsed.Port()
	}
	if parsed.User != nil {
		cfg.DBUser = parsed.User.Username()
		if password, ok := parsed.User.Password(); ok {
			cfg.DBPassword = password
		}
	}
	if name := strings.TrimPrefix(parsed.Path, "/"); name != "" {
		cfg.DBName = name
	}
	// Allow provider-specific query parameters such as ?tls=true without
	// overriding an explicit DB_TLS setting.
	if cfg.DBTLS == "" {
		cfg.DBTLS = parsed.Query().Get("tls")
	}
	return nil
}

func env(key, fallback string) string {
	if value, ok := os.LookupEnv(key); ok && strings.TrimSpace(value) != "" {
		return strings.TrimSpace(value)
	}
	return fallback
}

func envBool(key string, fallback bool) bool {
	value, ok := os.LookupEnv(key)
	if !ok {
		return fallback
	}
	parsed, err := strconv.ParseBool(value)
	if err != nil {
		return fallback
	}
	return parsed
}

func splitCSV(value string) []string {
	parts := strings.Split(value, ",")
	result := make([]string, 0, len(parts))
	for _, part := range parts {
		if trimmed := strings.TrimSpace(part); trimmed != "" {
			result = append(result, trimmed)
		}
	}
	return result
}
