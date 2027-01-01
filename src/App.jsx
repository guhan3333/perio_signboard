import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { WelcomePage } from './pages/WelcomePage';
import { HomePage } from './pages/HomePage';
import { DirectoryPage } from './pages/DirectoryPage';
import { DepartmentDetailsPage } from './pages/DepartmentDetailsPage';
import { RoutePreviewPage } from './pages/RoutePreviewPage';
import { NavigationScreenPage } from './pages/NavigationScreenPage';
import { QrScannerPage } from './pages/QrScannerPage';
import { NavigateDeepLinkPage } from './pages/NavigateDeepLinkPage';
import { DestinationReachedPage } from './pages/DestinationReachedPage';
import { GroundFloorRouteMapPage } from './pages/GroundFloorRouteMapPage';
import { AdminLayout } from './pages/admin/AdminLayout';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/departments" element={<DirectoryPage />} />
          <Route path="/department/:deptId" element={<DepartmentDetailsPage />} />
          <Route path="/route-preview" element={<RoutePreviewPage />} />
          <Route path="/guidance" element={<NavigationScreenPage />} />
          <Route path="/scan" element={<QrScannerPage />} />
          <Route path="/navigate" element={<NavigateDeepLinkPage />} />
          <Route path="/arrived" element={<DestinationReachedPage />} />
          <Route path="/map" element={<GroundFloorRouteMapPage />} />
          <Route path="/ground-map" element={<GroundFloorRouteMapPage />} />
          <Route path="/admin" element={<AdminLayout />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
