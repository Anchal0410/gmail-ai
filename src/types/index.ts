// types/index.ts
export type User = {
  id: string;
  email: string;
  fname?: string;
  lname?: string;
};

export type EmailItem = {
  id: string;
  sender_name?: string;
  sender_email?: string;
  subject?: string;
  snippet?: string;
  ai_summary?: string;
  threadId?: string;
};
