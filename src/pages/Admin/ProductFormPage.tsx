import React, { useEffect, useState } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { ProductForm } from '../../components/admin/ProductForm';
import { storeService } from '../../services/storeService';
import { firebaseProductService } from '../../services/firebase';
import { Product } from '../../types';

export const AdminProductFormPage: React.FC = () => {
  const { productId } = useParams<{ productId?: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState<boolean>(!!productId);

  useEffect(() => {
    if (!productId) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    (async () => {
      try {
        const prod = await firebaseProductService.getProductWithPrivateMetadata(productId);
        if (isMounted) {
          if (prod) {
            setProduct(prod);
          } else {
            // Fallback ke cache storeService
            setProduct(storeService.getProductById(productId) || null);
          }
        }
      } catch (err) {
        console.warn('Error loading product from Firestore in AdminProductFormPage:', err);
        if (isMounted) {
          setProduct(storeService.getProductById(productId) || null);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [productId]);

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-stone-500 font-medium">Memuat data produk dan metadata HPP...</p>
      </div>
    );
  }

  if (productId) {
    if (!product) {
      return <Navigate to="/admin/produk" replace />;
    }
    return <ProductForm initialProduct={product} isEditMode={true} />;
  }

  return <ProductForm isEditMode={false} />;
};
