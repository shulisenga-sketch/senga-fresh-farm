package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/models"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/services"
)

func TestAuthRejectsMissingOrMalformedAuthorizationHeader(t *testing.T) {
	gin.SetMode(gin.TestMode)
	auth := services.NewAuthService(nil, "test-secret", 0)

	cases := []struct {
		name   string
		header string
	}{
		{"missing", ""},
		{"wrong scheme", "Basic abc"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			recorder := httptest.NewRecorder()
			c, _ := gin.CreateTestContext(recorder)
			c.Request = httptest.NewRequest(http.MethodGet, "/api/v1/admin/dashboard", nil)
			if tc.header != "" {
				c.Request.Header.Set("Authorization", tc.header)
			}
			Auth(auth)(c)
			if recorder.Code != http.StatusUnauthorized {
				t.Fatalf("status = %d, want 401", recorder.Code)
			}
		})
	}
}

func TestRequireRoleAllowsAndDenies(t *testing.T) {
	gin.SetMode(gin.TestMode)

	cases := []struct {
		name       string
		user       *models.User
		roles      []string
		wantStatus int
		wantNext   bool
	}{
		{
			name:       "admin allowed",
			user:       &models.User{Role: models.Role{Name: models.RoleAdmin}},
			roles:      []string{models.RoleAdmin, models.RoleManager},
			wantStatus: http.StatusOK,
			wantNext:   true,
		},
		{
			name:       "manager denied admin only",
			user:       &models.User{Role: models.Role{Name: models.RoleManager}},
			roles:      []string{models.RoleAdmin},
			wantStatus: http.StatusForbidden,
		},
		{
			name:       "anonymous rejected",
			user:       nil,
			roles:      []string{models.RoleAdmin},
			wantStatus: http.StatusUnauthorized,
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			recorder := httptest.NewRecorder()
			router := gin.New()
			nextCalled := false
			router.GET("/", func(c *gin.Context) {
				if tc.user != nil {
					c.Set(authUserKey, tc.user)
				}
			}, RequireRole(tc.roles...), func(c *gin.Context) {
				nextCalled = true
				c.Status(http.StatusOK)
			})
			router.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, "/", nil))
			if recorder.Code != tc.wantStatus {
				t.Fatalf("status = %d, want %d", recorder.Code, tc.wantStatus)
			}
			if nextCalled != tc.wantNext {
				t.Fatalf("next called = %v, want %v", nextCalled, tc.wantNext)
			}
		})
	}
}

func TestSecurityHeaders(t *testing.T) {
	gin.SetMode(gin.TestMode)
	recorder := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(recorder)
	c.Request = httptest.NewRequest(http.MethodGet, "/", nil)
	SecurityHeaders(true)(c)

	expected := map[string]string{
		"X-Content-Type-Options": "nosniff",
		"X-Frame-Options":        "DENY",
		"Referrer-Policy":        "strict-origin-when-cross-origin",
		"Cache-Control":          "no-store",
	}
	for header, want := range expected {
		if got := recorder.Header().Get(header); got != want {
			t.Fatalf("%s = %q, want %q", header, got, want)
		}
	}
	if recorder.Header().Get("Strict-Transport-Security") == "" {
		t.Fatal("expected HSTS header in production mode")
	}
}
