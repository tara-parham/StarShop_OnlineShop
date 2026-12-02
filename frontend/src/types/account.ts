export interface UserInfo {
  name: string;
  email: string;
  address: string;
  city: string;
  zipcode: string;
}

export interface User extends UserInfo {
  id: string;
  role: "admin" | "customer";
}

export interface Order {
  id: string;
  createdAt: string;
  status: "placed";
  shipping: UserInfo;
  items: {
    productId: string;
    name: string;
    image: string;
    price: number;
    quantity: number;
  }[];
  total: number;
}
