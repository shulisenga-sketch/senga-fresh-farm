package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/utils"
)

func (h *Handler) AdminUploadImage(c *gin.Context) {
	file, err := c.FormFile("image")
	if err != nil {
		file, err = c.FormFile("file")
	}
	if err != nil {
		utils.ValidationError(c, "Select an image file to upload.")
		return
	}
	url, err := h.Storage.Upload(file)
	if err != nil {
		utils.Error(c, http.StatusBadRequest, "upload_failed", err.Error())
		return
	}
	utils.Success(c, http.StatusCreated, "Image uploaded successfully.", gin.H{
		"url":       url,
		"file_name": file.Filename,
	})
}
