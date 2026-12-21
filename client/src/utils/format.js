export const getErrorMessage = (
  error,
  fallback = "Something went wrong. Please try again.",
) => {
  const data = error?.response?.data;

  if (data?.errors && typeof data.errors === "object") {
    const [field, messages] =
      Object.entries(data.errors).find(([, list]) => list?.length) || [];

    if (field) {
      return `${data.message ? `${data.message} – ` : ""}${field}: ${messages[0]}`;
    }
  }

  if (data?.message) return data.message;

  if (error?.request && !error?.response) {
    return "Cannot reach the server. Make sure the backend is running.";
  }

  return fallback;
};

export const timeAgo = (value) => {
  if (!value) return "Never";

  const seconds = Math.max(
    0,
    Math.round((Date.now() - new Date(value)) / 1000),
  );

  if (seconds < 10) return "Just now";
  if (seconds < 60) return `${seconds}s ago`;

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  return `${Math.floor(hours / 24)}d ago`;
};

export const formatDuration = (ms) => {
  if (ms === null || ms === undefined) return "--";

  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes}m`;
  if (minutes) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
};

export const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "--";
