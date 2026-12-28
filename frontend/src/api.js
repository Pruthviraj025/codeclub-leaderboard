const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function getToken() {
    return localStorage.getItem("token") || sessionStorage.getItem("token");
}

async function request(path, options = {}) {
    const token = getToken();
    const timeoutMs = options.timeoutMs || 60000;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    let res;
    try {
        res = await fetch(`${BASE_URL}${path}`, {
            ...options,
            signal: controller.signal,
            headers: {
                "Content-Type": "application/json",
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
                ...(options.headers || {})
            }
        });
    } catch (err) {
        if (err.name === "AbortError") {
            throw new Error("Request timed out. The server may be slow to respond — try again.");
        }
        throw new Error("Network error. Check your connection and try again.");
    } finally {
        clearTimeout(timeoutId);
    }

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
        throw new Error(res.ok ? "Unexpected response from server." : `Server error (${res.status}). Backend may still be starting.`);
    }
    const data = await res.json();
    if (!res.ok) {
        if (res.status === 401 && !path.startsWith('/auth/')) {
            clearSession();
            if (typeof window !== 'undefined' && window.location.pathname !== '/') {
                window.location.href = '/?mode=login';
            }
        }
        throw new Error(data.error || "Request failed.");
    }
    return data;
}

export const api = {
    signup: body => request("/auth/signup", { method: "POST", body: JSON.stringify(body) }),
    login: body => request("/auth/login", { method: "POST", body: JSON.stringify(body) }),
    googleConfig: () => request("/auth/google-config"),
    googleAuth: (credential, rememberMe) => request("/auth/google", { method: "POST", body: JSON.stringify({ credential, rememberMe }) }),
    googleComplete: (googleToken, usn, rememberMe) => request("/auth/google/complete", { method: "POST", body: JSON.stringify({ googleToken, usn, rememberMe }) }),
    forgotPassword: email => request("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) }),
    resendOtp: email => request("/auth/resend-otp", { method: "POST", body: JSON.stringify({ email }) }),
    verifyOtp: (email, otp) => request("/auth/verify-otp", { method: "POST", body: JSON.stringify({ email, otp }) }),
    resetPassword: (resetToken, newPassword) => request("/auth/reset-password", { method: "POST", body: JSON.stringify({ resetToken, newPassword }) }),
    currentLeaderboard: () => request("/leaderboard/current"),
    refresh: () => request("/leaderboard/refresh", { method: "POST" }),
    refreshCf: () => request("/leaderboard/refresh/cf", { method: "POST" }),
    refreshLc: () => request("/leaderboard/refresh/lc", { method: "POST", timeoutMs: 100000 }),
    refreshCc: () => request("/leaderboard/refresh/cc", { method: "POST" }),
    refreshAtcoder: () => request("/leaderboard/refresh/atcoder", { method: "POST", timeoutMs: 100000 }),
    profile: userId => {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
        return request(`/profile/${userId}?tz=${encodeURIComponent(tz)}`);
    },
    updateEmail: email => request("/profile/me/email", { method: "PATCH", body: JSON.stringify({ email }) }),
    startCfVerification: cfHandle => request("/cf/start-verification", { method: "POST", body: JSON.stringify({ cfHandle }) }),
    checkCfVerification: () => request("/cf/verify", { method: "POST" }),
    disconnectCf: () => request("/cf/disconnect", { method: "DELETE" }),
    startLcVerification: lcUsername => request("/lc/start-verification", { method: "POST", body: JSON.stringify({ username: lcUsername }) }),
    verifyLc: () => request("/lc/verify", { method: "POST" }),
    lcStatus: () => request("/lc/status"),
    disconnectLc: () => request("/lc/disconnect", { method: "DELETE" }),
    startCcVerification: ccHandle => request("/cc/start-verification", { method: "POST", body: JSON.stringify({ ccHandle }) }),
    checkCcVerification: () => request("/cc/verify", { method: "POST" }),
    ccStatus: () => request("/cc/status"),
    disconnectCc: () => request("/cc/disconnect", { method: "DELETE" }),
    startAtcoderVerification: atcoderHandle => request("/atcoder/start-verification", { method: "POST", body: JSON.stringify({ atcoderHandle }) }),
    checkAtcoderVerification: () => request("/atcoder/verify", { method: "POST" }),
    atcoderStatus: () => request("/atcoder/status"),
    disconnectAtcoder: () => request("/atcoder/disconnect", { method: "DELETE" }),
    contests: () => request("/contests"),
    analyticsDays: () => request("/analytics/days"),
    analyticsForDay: date => request(`/analytics/day/${date}`),
    analyticsRange: () => request("/analytics/range"),
    analyticsDeductions: () => request(`/analytics/deductions?tzOffset=${new Date().getTimezoneOffset()}`),
    adminListUsers: () => request("/admin/users"),
    adminListSubmissions: (status = "unreviewed") => request(`/admin/submissions?status=${status}`),
    adminSoftRemove: (userId, reason) => request(`/admin/users/${userId}/soft-remove`, { method: "POST", body: JSON.stringify({ reason }) }),
    adminReactivate: (userId, reason) => request(`/admin/users/${userId}/reactivate`, { method: "POST", body: JSON.stringify({ reason }) }),
    adminHardDelete: (userId, reason) => request(`/admin/users/${userId}`, { method: "DELETE", body: JSON.stringify({ reason }) }),
    adminReviewSubmission: (submissionId, status, reason) => request(`/admin/submissions/${submissionId}/review`, { method: "PATCH", body: JSON.stringify({ status, reason }) }),
    adminAuditLog: () => request("/admin/audit-log"),
    adminListSuggestions: () => request("/admin/suggestions"),
    adminDeleteSuggestion: suggestionId => request(`/admin/suggestions/${suggestionId}`, { method: "DELETE" }),
    submitSuggestion: text => request("/suggestions", { method: "POST", body: JSON.stringify({ text }) }),
    mySuggestions: () => request("/suggestions/mine"),
    editSuggestion: (id, text) => request(`/suggestions/${id}`, { method: "PATCH", body: JSON.stringify({ text }) }),
    addToSuggestion: (id, text) => request(`/suggestions/${id}/additions`, { method: "POST", body: JSON.stringify({ text }) }),
    editAddition: (id, additionId, text) => request(`/suggestions/${id}/additions/${additionId}`, { method: "PATCH", body: JSON.stringify({ text }) }),
    adminReviewSuggestion: (id, body) => request(`/admin/suggestions/${id}/review`, { method: "PATCH", body: JSON.stringify(body) }),
    discussList: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return request(`/discuss${query ? `?${query}` : ''}`);
    },
    discussPost: text => request("/discuss", { method: "POST", body: JSON.stringify({ text }) }),
    discussEdit: (id, text) => request(`/discuss/${id}`, { method: "PATCH", body: JSON.stringify({ text }) }),
    discussDelete: id => request(`/discuss/${id}`, { method: "DELETE" }),
    hackathons: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return request(`/hackathons${query ? `?${query}` : ''}`);
    },
    sheetsProgress: () => request("/sheets/progress"),
    sheetsSync: () => request("/sheets/sync", { method: "POST" }),
    sheetsToggle: (sheetId, problemId, solved) => request("/sheets/toggle", { method: "POST", body: JSON.stringify({ sheetId, problemId, solved }) }),
    sheetsImportLc: slugs => request("/sheets/import-lc", { method: "POST", body: JSON.stringify({ slugs }) }),
    sheetsConnectTuf: tufUsername => request("/sheets/tuf", { method: "POST", body: JSON.stringify({ tufUsername }) })
};

export function saveSession(token, user, rememberMe = true) {
    if (rememberMe) {
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");
    } else {
        sessionStorage.setItem("token", token);
        sessionStorage.setItem("user", JSON.stringify(user));
        localStorage.removeItem("token");
        localStorage.removeItem("user");
    }
}

export function getSessionUser() {
    const raw = localStorage.getItem("user") || sessionStorage.getItem("user");
    try {
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export function clearSession() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
}

export function warmUpServer() {
    fetch(`${BASE_URL}/health`).catch(() => { });
}
