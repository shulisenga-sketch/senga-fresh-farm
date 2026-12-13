package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/middleware"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/services"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/utils"
)

type loginInput struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

func (h *Handler) AdminLogin(c *gin.Context) {
	var input loginInput
	if !bindJSON(c, &input) {
		return
	}
	if input.Email == "" || input.Password == "" {
		utils.ValidationError(c, "Email and password are required.")
		return
	}
	result, err := h.Auth.Login(input.Email, input.Password)
	if err != nil {
		if err == services.ErrAccountDisabled {
			utils.Error(c, http.StatusForbidden, "account_disabled", err.Error())
			return
		}
		utils.Error(c, http.StatusUnauthorized, "invalid_credentials", "Invalid email or password.")
		return
	}
	utils.Success(c, http.StatusOK, "Signed in successfully.", result)
}

func (h *Handler) AdminLogout(c *gin.Context) {
	// Tokens are stateless; the client removes the token from secure storage.
	utils.Success(c, http.StatusOK, "Signed out successfully.", gin.H{"signed_out": true})
}

func (h *Handler) AdminMe(c *gin.Context) {
	user := middleware.CurrentUser(c)
	if user == nil {
		utils.Error(c, http.StatusUnauthorized, "unauthorized", "Authentication is required.")
		return
	}
	utils.Success(c, http.StatusOK, "Current administrator loaded.", user)
}
