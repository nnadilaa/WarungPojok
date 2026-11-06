import React from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { ProductForm } from '../../components/admin/ProductForm';
import { storeService } from '../../services/storeService';

export const AdminProductFormPage: React.FC = () => {
  const { productId } = useParams<{ productId?: string }>();

  if (productId) {
    const product = storeService.getProductById(productId);
    if (!product) {
      return <Navigate to="/admin/produk" replace />;
    }
    return <ProductForm initialProduct={product} isEditMode={true} />;
  }

  return <ProductForm isEditMode={false} />;
};
