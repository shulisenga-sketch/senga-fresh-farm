package middleware

import (
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/models"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/services"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/utils"
)

const authUserKey = "auth_user"

func Auth(auth *services.AuthService) gin.HandlerFunc {
	return func(c *gin.Context) {
		header := c.GetHeader("Authorization")
		if !strings.HasPrefix(header, "Bearer ") {
			utils.Error(c, http.StatusUnauthorized, "unauthorized", "Authentication is required.")
			return
		}
		tokenString := strings.TrimSpace(strings.TrimPrefix(header, "Bearer "))
		claims, err := auth.ParseToken(tokenString)
		if err != nil {
			utils.Error(c, http.StatusUnauthorized, "invalid_token", "Your session has expired. Please sign in again.")
			return
		}
		user, err := auth.GetUser(claims.UserID)
		if err != nil || !user.IsActive {
			utils.Error(c, http.StatusUnauthorized, "unauthorized", "This account is not available.")
			return
		}
		if user.Role.Name != models.RoleAdmin && user.Role.Name != models.RoleManager {
			utils.Error(c, http.StatusForbidden, "forbidden", "You do not have permission to access this area.")
			return
		}
		c.Set(authUserKey, user)
		c.Next()
	}
}

func RequireRole(roles ...string) gin.HandlerFunc {
	allowed := make(map[string]bool, len(roles))
	for _, role := range roles {
		allowed[role] = true
	}
	return func(c *gin.Context) {
		user := CurrentUser(c)
		if user == nil {
			utils.Error(c, http.StatusUnauthorized, "unauthorized", "Authentication is required.")
			return
		}
		if !allowed[user.Role.Name] {
			utils.Error(c, http.StatusForbidden, "forbidden", "You do not have permission to perform this action.")
			return
		}
		c.Next()
	}
}

func CurrentUser(c *gin.Context) *models.User {
	value, exists := c.Get(authUserKey)
	if !exists {
		return nil
	}
	user, ok := value.(*models.User)
	if !ok {
		return nil
	}
	return user
}

func SecurityHeaders(production bool) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Header("X-Content-Type-Options", "nosniff")
		c.Header("X-Frame-Options", "DENY")
		c.Header("Referrer-Policy", "strict-origin-when-cross-origin")
		c.Header("Permissions-Policy", "geolocation=(), microphone=(), camera=()")
		c.Header("Cross-Origin-Resource-Policy", "cross-origin")
		c.Header("X-XSS-Protection", "0")
		if strings.HasPrefix(c.Request.URL.Path, "/uploads/") {
			// Uploaded images are immutable once written, so let browsers and CDNs cache them.
			c.Header("Cache-Control", "public, max-age=604800, immutable")
		} else {
			c.Header("Cache-Control", "no-store")
		}
		if production {
			c.Header("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
		}
		c.Next()
	}
}

type rateEntry struct {
	count   int
	resetAt time.Time
}

type RateLimiter struct {
	mu      sync.Mutex
	entries map[string]*rateEntry
	limit   int
	window  time.Duration
	prefix  string
}

func NewRateLimiter(prefix string, limit int, window time.Duration) *RateLimiter {
	return &RateLimiter{
		entries: make(map[string]*rateEntry),
		limit:   limit,
		window:  window,
		prefix:  prefix,
	}
}

func (r *RateLimiter) Middleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		key := r.prefix + ":" + c.ClientIP()
		now := time.Now()
		r.mu.Lock()
		entry, ok := r.entries[key]
		if !ok || now.After(entry.resetAt) {
			entry = &rateEntry{count: 0, resetAt: now.Add(r.window)}
			r.entries[key] = entry
		}
		entry.count++
		remaining := r.limit - entry.count
		allowed := remaining >= 0
		resetUnix := entry.resetAt.Unix()
		if len(r.entries) > 10000 {
			for k, v := range r.entries {
				if now.After(v.resetAt) {
					delete(r.entries, k)
				}
			}
		}
		r.mu.Unlock()

		c.Header("X-RateLimit-Limit", itoa(r.limit))
		if remaining < 0 {
			c.Header("X-RateLimit-Remaining", "0")
		} else {
			c.Header("X-RateLimit-Remaining", itoa(remaining))
		}
		c.Header("X-RateLimit-Reset", itoa64(resetUnix))
		if !allowed {
			c.Header("Retry-After", itoa64(int64(r.window.Seconds())))
			utils.Error(c, http.StatusTooManyRequests, "rate_limited", "Too many requests. Please wait a moment and try again.")
			return
		}
		c.Next()
	}
}

func itoa(v int) string {
	return itoa64(int64(v))
}

func itoa64(v int64) string {
	if v == 0 {
		return "0"
	}
	negative := v < 0
	if negative {
		v = -v
	}
	buf := make([]byte, 0, 20)
	for v > 0 {
		buf = append([]byte{byte('0' + v%10)}, buf...)
		v /= 10
	}
	if negative {
		return "-" + string(buf)
	}
	return string(buf)
}
