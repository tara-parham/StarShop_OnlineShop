export type Category = "Cosmetics" | "Skin Care" | "Hair Care" | "Self Care";

export interface Product {
  id: string;
  name: string;
  brand: string;
  price: number;
  rating: number;
  ratingCount: number;
  description: string;
  image: string;
  category: Category;
  inStock: boolean;
  newProduct: boolean;
  popularProduct: boolean;
}

export type CommentReaction = "like" | "dislike";

export interface ProductComment {
  id: string;
  parentId: string | null;
  authorName: string;
  body: string;
  createdAt: string;
  likes: number;
  dislikes: number;
  myReaction: CommentReaction | null;
}

export interface ProductFeedbackData {
  myRating: number | null;
  comments: ProductComment[];
}
