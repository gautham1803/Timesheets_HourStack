import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './providers/ThemeProvider';
import { QueryProvider } from './providers/QueryProvider';
import { AuthProvider } from './providers/AuthProvider';
import { Auth0ProviderWithNavigate } from './providers/Auth0ProviderWithNavigate';
import { AppLayout } from './components/layout/AppLayout';
import { ToastContainer } from './components/ui/Toast';
import { ChatBot } from './components/chatbot/ChatBot';

import Dashboard from './pages/Dashboard';
import MyTimes from './pages/MyTimes';
import WeeklyView from './pages/WeeklyView';
import CalendarView from './pages/CalendarView';
import Absence from './pages/Absence';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import Settings from './pages/Settings';
import LoginPage from './pages/LoginPage';

// Manager pages
import ManagerDashboard from './pages/manager/ManagerDashboard';
import TimesheetApprovals from './pages/manager/TimesheetApprovals';
import TeamMembers from './pages/manager/TeamMembers';
import ManagerProjects from './pages/manager/ManagerProjects';
import Reports from './pages/manager/Reports';
import LeaveApprovals from './pages/manager/LeaveApprovals';

import { RoleRouter } from './components/layout/RoleRouter';

function App() {
  return (
    <ThemeProvider>
      <QueryProvider>
        <BrowserRouter>
          <Auth0ProviderWithNavigate>
            <AuthProvider>
              <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<AppLayout />}>
                {/* Role-based dashboard */}
                <Route path="/" element={
                  <RoleRouter
                    employeeComponent={<Dashboard />}
                    managerComponent={<ManagerDashboard />}
                  />
                } />

                {/* Employee routes */}
                <Route path="/my-times" element={<MyTimes />} />
                <Route path="/week" element={<WeeklyView />} />
                <Route path="/calendar" element={<CalendarView />} />
                <Route path="/absence" element={<Absence />} />
                <Route path="/tasks" element={<Projects />} />
                <Route path="/tasks/:id" element={<ProjectDetail />} />

                {/* Manager routes */}
                <Route path="/manager/approvals" element={<TimesheetApprovals />} />
                <Route path="/manager/team" element={<TeamMembers />} />
                <Route path="/manager/projects" element={<ManagerProjects />} />
                <Route path="/manager/reports" element={<Reports />} />
                <Route path="/manager/leave" element={<LeaveApprovals />} />

                <Route path="/settings" element={<Settings />} />
              </Route>
            </Routes>
            <ToastContainer />
              <ChatBot />
            </AuthProvider>
          </Auth0ProviderWithNavigate>
        </BrowserRouter>
      </QueryProvider>
    </ThemeProvider>
  );
}

export default App;
