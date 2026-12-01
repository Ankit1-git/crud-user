export interface UserRecord {
  id: number;
  name: string;
  email: string;
  age: number;
  image_key: string | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserFormValues {
  name: string;
  email: string;
  age: number;
}
