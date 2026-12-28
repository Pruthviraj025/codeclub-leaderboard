import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import PrivacyPage from "./pages/PrivacyPage";
import LeaderboardPage from "./pages/LeaderboardPage";
import ContestsPage from "./pages/ContestsPage";
import HackathonsPage from "./pages/HackathonsPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import ProfilePage from "./pages/ProfilePage";
import AdminPage from "./pages/AdminPage";
import SuggestionsPage from "./pages/SuggestionsPage";
import ProtectedRoute from "./components/ProtectedRoute";
import DiscussPage from "./pages/DiscussPage";
import SheetsPage from "./pages/SheetsPage";
import SnowfallOverlay from "./components/SnowfallOverlay";

const SNOW_SURFACE_SELECTOR =
    '.snow-surface, .leaderboard-queue, .sheets-main-table, .refresh-btn, .page-main input[type="text"], .page-main select:not(.profile-year-select), .analytics-chart-card, .analytics-tabs-row, .contests-header-row button, .hackathons-header-row button, .discuss-composer, .discuss-card, .suggestions-main-form, .contests-grid-responsive:first-of-type, .hackathons-grid-responsive:first-of-type, .profile-back-btn, .profile-main-card, .app-sidebar .nav-link.active, .theme-toggle-btn, .suggestion-btn';

const SNOWBALL_SURFACE_SELECTOR =
    '.leaderboard-queue, .analytics-chart-card, .profile-main-card, .sheets-main-table, .discuss-composer, .suggestions-main-form, .contests-grid-responsive:first-of-type, .hackathons-grid-responsive:first-of-type';

function AppRoutes() {
    const location = useLocation();
    const showSnow = location.pathname !== "/" && location.pathname !== "/forgot-password";

    return (
        <>
            {showSnow && (
                <SnowfallOverlay
                    surfaceSelector={SNOW_SURFACE_SELECTOR}
                    snowballSelector={SNOWBALL_SURFACE_SELECTOR}
                />
            )}
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/leaderboard" element={<ProtectedRoute><LeaderboardPage /></ProtectedRoute>} />
                <Route path="/contests" element={<ProtectedRoute><ContestsPage /></ProtectedRoute>} />
                <Route path="/hackathons" element={<ProtectedRoute><HackathonsPage /></ProtectedRoute>} />
                <Route path="/analytics" element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
                <Route path="/profile/:userId" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                <Route path="/admin" element={<ProtectedRoute adminOnly><AdminPage /></ProtectedRoute>} />
                <Route path="/suggestions" element={<ProtectedRoute><SuggestionsPage /></ProtectedRoute>} />
                <Route path="/discuss" element={<ProtectedRoute><DiscussPage /></ProtectedRoute>} />
                <Route path="/sheets" element={<ProtectedRoute><SheetsPage /></ProtectedRoute>} />
            </Routes>
        </>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <AppRoutes />
        </BrowserRouter>
    );
}