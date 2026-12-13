package handlers

import (
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/repositories"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/services"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/utils"
)

func (h *Handler) AdminListProducts(c *gin.Context) {
	page, perPage := utils.ParsePagination(c)
	filter := repositories.ProductFilter{
		Page:         page,
		PerPage:      perPage,
		Search:       c.Query("search"),
		CategorySlug: c.Query("category"),
		ProductType:  c.Query("type"),
		Sort:         c.Query("sort"),
	}
	switch c.Query("status") {
	case "active":
		active := true
		filter.Active = &active
	case "inactive":
		active := false
		filter.Active = &active
	}
	if featured, exists := utils.QueryBool(c, "featured"); exists {
		filter.Featured = &featured
	}
	products, total, err := h.Catalog.ListProducts(filter)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Paginated(c, "Products loaded successfully.", products, page, perPage, total)
}

func (h *Handler) AdminGetProduct(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	product, err := h.Catalog.GetProduct(formatUint(id), false)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Product loaded successfully.", product)
}

func (h *Handler) AdminCreateProduct(c *gin.Context) {
	var input services.ProductInput
	if !bindJSON(c, &input) {
		return
	}
	product, err := h.Catalog.CreateProduct(input)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusCreated, "Product created successfully.", product)
}

func (h *Handler) AdminUpdateProduct(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	var input services.ProductInput
	if !bindJSON(c, &input) {
		return
	}
	product, err := h.Catalog.UpdateProduct(id, input)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Product updated successfully.", product)
}

func (h *Handler) AdminDeleteProduct(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	if err := h.Catalog.DeleteProduct(id); err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Product deleted successfully.", gin.H{"deleted": true})
}

func (h *Handler) AdminListCategories(c *gin.Context) {
	categories, _, err := h.Catalog.ListCategories(false)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Categories loaded successfully.", categories)
}

func (h *Handler) AdminCreateCategory(c *gin.Context) {
	var input services.CategoryInput
	if !bindJSON(c, &input) {
		return
	}
	category, err := h.Catalog.CreateCategory(input)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusCreated, "Category created successfully.", category)
}

func (h *Handler) AdminUpdateCategory(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	var input services.CategoryInput
	if !bindJSON(c, &input) {
		return
	}
	category, err := h.Catalog.UpdateCategory(id, input)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Category updated successfully.", category)
}

func (h *Handler) AdminDeleteCategory(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	if err := h.Catalog.DeleteCategory(id); err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Category deleted successfully.", gin.H{"deleted": true})
}

func formatUint(value uint) string {
	return fmt.Sprintf("%d", value)
}
