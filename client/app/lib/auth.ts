function decodeToken(token: string): Record<string, unknown> | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(
      decodeURIComponent(
        atob(normalized)
          .split("")
          .map((character) => `%${character.charCodeAt(0).toString(16).padStart(2, "0")}`)
          .join("")
      )
    );
  } catch {
    return null;
  }
}

export function getTokenRole(token: string): string | null {
  const decoded = decodeToken(token);
  return typeof decoded?.role === "string" ? decoded.role : null;
}

export function getTokenName(token: string): string | null {
  const decoded = decodeToken(token);
  return typeof decoded?.name === "string" && decoded.name.trim()
    ? decoded.name.trim()
    : null;
}
