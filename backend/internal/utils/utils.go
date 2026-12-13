package utils

import (
	"crypto/rand"
	"fmt"
	"math/big"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"
	"unicode"

	"github.com/gin-gonic/gin"
)

type PageMeta struct {
	Page       int   `json:"page"`
	PerPage    int   `json:"per_page"`
	Total      int64 `json:"total"`
	TotalPages int   `json:"total_pages"`
}

func Success(c *gin.Context, status int, message string, data any) {
	c.JSON(status, gin.H{
		"success": true,
		"message": message,
		"data":    data,
	})
}

func Paginated(c *gin.Context, message string, data any, page, perPage int, total int64) {
	totalPages := 0
	if perPage > 0 {
		totalPages = int((total + int64(perPage) - 1) / int64(perPage))
	}
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": message,
		"data":    data,
		"meta": PageMeta{
			Page:       page,
			PerPage:    perPage,
			Total:      total,
			TotalPages: totalPages,
		},
	})
}

func Error(c *gin.Context, status int, code, message string) {
	c.AbortWithStatusJSON(status, gin.H{
		"success": false,
		"message": message,
		"error": gin.H{
			"code": code,
		},
	})
}

func ValidationError(c *gin.Context, message string) {
	Error(c, http.StatusUnprocessableEntity, "validation_error", message)
}

func ParsePagination(c *gin.Context) (page, perPage int) {
	page, _ = strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ = strconv.Atoi(c.DefaultQuery("per_page", "12"))
	if page < 1 {
		page = 1
	}
	if perPage < 1 {
		perPage = 12
	}
	if perPage > 100 {
		perPage = 100
	}
	return page, perPage
}

func Slugify(value string) string {
	value = strings.ToLower(strings.TrimSpace(value))
	var b strings.Builder
	lastDash := false
	for _, r := range value {
		switch {
		case unicode.IsLetter(r) || unicode.IsDigit(r):
			b.WriteRune(r)
			lastDash = false
		default:
			if !lastDash && b.Len() > 0 {
				b.WriteRune('-')
				lastDash = true
			}
		}
	}
	return strings.Trim(b.String(), "-")
}

var nonDigits = regexp.MustCompile(`\D`)

// NormalizeTanzanianPhone returns a phone in 255XXXXXXXXX form.
func NormalizeTanzanianPhone(raw string) (string, error) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return "", fmt.Errorf("phone number is required")
	}
	digits := nonDigits.ReplaceAllString(raw, "")
	switch {
	case len(digits) == 10 && strings.HasPrefix(digits, "0"):
		digits = "255" + digits[1:]
	case len(digits) == 9 && (strings.HasPrefix(digits, "6") || strings.HasPrefix(digits, "7")):
		digits = "255" + digits
	case len(digits) == 12 && strings.HasPrefix(digits, "255"):
		// already normalized
	default:
		return "", fmt.Errorf("enter a valid Tanzanian phone number, for example +255 784 803 072")
	}
	if len(digits) != 12 || !strings.HasPrefix(digits, "255") {
		return "", fmt.Errorf("enter a valid Tanzanian phone number")
	}
	return digits, nil
}

func FormatPhone(normalized string) string {
	if len(normalized) == 12 && strings.HasPrefix(normalized, "255") {
		return "+" + normalized
	}
	if strings.HasPrefix(normalized, "+") {
		return normalized
	}
	return "+" + normalized
}

func GenerateOrderReference() string {
	const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
	suffix := make([]byte, 6)
	for i := range suffix {
		n, err := rand.Int(rand.Reader, big.NewInt(int64(len(alphabet))))
		if err != nil {
			suffix[i] = alphabet[time.Now().UnixNano()%int64(len(alphabet))]
			continue
		}
		suffix[i] = alphabet[n.Int64()]
	}
	return fmt.Sprintf("SFF-%s-%s", time.Now().UTC().Format("20060102"), string(suffix))
}

func QueryBool(c *gin.Context, key string) (bool, bool) {
	value, exists := c.GetQuery(key)
	if !exists || value == "" {
		return false, false
	}
	return value == "true" || value == "1", true
}
