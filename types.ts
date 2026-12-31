
export interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  category: string;
  status: 'In Stock' | 'Out of Stock' | 'Syncing';
}

export interface Order {
  id: string;
  date: string;
  total: number;
  status: 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
  items: string[];
}

export interface Post {
  id: string;
  author: string;
  handle: string;
  avatar: string;
  content: string;
  likes: number;
  reposts: number;
  timestamp: string;
  productId?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: 'User' | 'Admin';
}
