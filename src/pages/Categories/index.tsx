import React from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { ProductsPage } from '../Products';

export const CategoryPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();

  if (!slug) {
    return <Navigate to="/produk" replace />;
  }

  return <ProductsPage />;
};
