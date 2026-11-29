// ============================================================
// User DTOs — Dùng cho hiển thị thông tin người dùng
// ============================================================

/** Thông tin user rút gọn hiển thị trong cards, comments, etc. */
export interface UserDto {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

// ============================================================
// Auth context types
// ============================================================

export type CurrentUserResponse =
  | {
      authenticated: false;
      error: string | undefined;
    }
  | {
      authenticated: true;
      id: string;
      email: string;
      username: string;
      displayName: string | null;
      avatarUrl: string | null;
      roles: string[];
      permissions: string;
    };

export class CurrentUser {
  id: string;
  email: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  roles: string[];
  permissions: bigint;

  constructor(
    id: string,
    email: string,
    username: string,
    displayName: string | null | undefined,
    avatarUrl: string | null | undefined,
    roles: string[] | undefined,
    permissions: string | undefined,
  ) {
    this.id = id;
    this.email = email;
    this.username = username;
    this.displayName = displayName ?? null;
    this.avatarUrl = avatarUrl ?? null;
    this.roles = roles || [];
    this.permissions = BigInt(permissions || '0');
  }
}
