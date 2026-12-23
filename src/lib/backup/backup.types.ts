
export interface BackupResult {
  fileName: string;
  content: string;
  createdAt: string;
}

export interface RestoreResult {
  success: boolean;
  message: string;
}
