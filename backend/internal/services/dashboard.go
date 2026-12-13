package services

import (
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/repositories"
)

type DashboardService struct {
	dashboard *repositories.DashboardRepository
}

func NewDashboardService(dashboard *repositories.DashboardRepository) *DashboardService {
	return &DashboardService{dashboard: dashboard}
}

func (s *DashboardService) Get() (*repositories.Dashboard, error) {
	return s.dashboard.GetDashboard()
}
