import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  MapPin, 
  Plus, 
  ChevronRight, 
  ShieldCheck, 
  AlertCircle,
  Truck
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { addressService } from '../../services/addressService';
import { storeService } from '../../services/storeService';
import { SavedAddress } from '../../types';
import { AccountSidebar } from '../../components/account/AccountSidebar';
import { AddressCard } from '../../components/address/AddressCard';
import { AddressFormModal } from '../../components/address/AddressFormModal';
import { ConfirmationDialog } from '../../components/common/ConfirmationDialog';

export const SavedAddressesPage: React.FC = () => {
  const { currentUser } = useAuth();
  const toast = useToast();
  const allOrders = storeService.getOrders();

  const userId = currentUser?.uid || 'usr-customer-nadila';

  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<SavedAddress | null>(null);
  const [deletingAddress, setDeletingAddress] = useState<SavedAddress | null>(null);

  const loadUserAddresses = () => {
    const list = addressService.getAddresses(userId);
    setAddresses(list);
  };

  useEffect(() => {
    loadUserAddresses();
  }, [userId]);

  const handleOpenAddModal = () => {
    setEditingAddress(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (addr: SavedAddress) => {
    setEditingAddress(addr);
    setIsModalOpen(true);
  };

  const handleSaveAddress = (data: Omit<SavedAddress, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (editingAddress) {
      const updated = addressService.updateAddress(editingAddress.id, data);
      if (updated) {
        toast.success('Alamat berhasil diperbarui!');
        loadUserAddresses();
      } else {
        toast.error('Gagal memperbarui alamat.');
      }
    } else {
      const created = addressService.addAddress(data);
      if (created) {
        toast.success('Alamat berhasil ditambahkan!');
        loadUserAddresses();
      } else {
        toast.error('Gagal menambahkan alamat baru.');
      }
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingAddress) return;
    const ok = addressService.deleteAddress(deletingAddress.id);
    if (ok) {
      toast.success('Alamat berhasil dihapus!');
      loadUserAddresses();
    } else {
      toast.error('Gagal menghapus alamat.');
    }
    setDeletingAddress(null);
  };

  const handleSetDefault = (addr: SavedAddress) => {
    const ok = addressService.setDefaultAddress(addr.id, userId);
    if (ok) {
      toast.success('Alamat utama berhasil diubah!');
      loadUserAddresses();
    } else {
      toast.error('Gagal mengubah alamat utama.');
    }
  };

  return (
    <div className="space-y-6 pb-16 max-w-7xl mx-auto px-4 sm:px-6">
      
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 pt-2">
        <Link to="/" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <Link to="/akun/profil" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Akun Saya
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <span className="font-semibold text-stone-900 dark:text-stone-100">
          Alamat Tersimpan
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight">
            Alamat Tersimpan
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            Kelola daftar alamat rumah dan kantor untuk mempermudah pengantaran belanjaan sembako.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="px-5 py-2.5 rounded-2xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition-colors shadow-sm flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Alamat Baru</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Account Sidebar */}
        <div className="lg:col-span-4">
          <AccountSidebar orderCount={allOrders.length} />
        </div>

        {/* Right Column: Address Cards List */}
        <div className="lg:col-span-8 space-y-4">
          
          {/* Quick Notice Info */}
          <div className="p-4 rounded-3xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/60 text-xs text-stone-700 dark:text-stone-300 flex items-start gap-3">
            <Truck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold text-emerald-900 dark:text-emerald-300">
                Alamat Utama Otomatis Digunakan Saat Checkout
              </p>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                Anda dapat memilih alamat pengantaran lain atau menambahkan alamat baru kapan saja saat memesan sembako.
              </p>
            </div>
          </div>

          {/* Empty State */}
          {addresses.length === 0 ? (
            <div className="p-12 rounded-3xl bg-white dark:bg-[#15201d] border border-dashed border-stone-300 dark:border-stone-800 text-center space-y-4 shadow-xs">
              <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <MapPin className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="font-extrabold text-base text-stone-900 dark:text-stone-100">
                  Belum Ada Alamat Tersimpan
                </h3>
                <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
                  Simpan alamat rumah atau kantor Anda sekarang agar proses checkout belanjaan dapur menjadi lebih cepat dan praktis.
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 transition-colors shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Alamat Pertama</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {addresses.map((address) => (
                <AddressCard
                  key={address.id}
                  address={address}
                  onEdit={handleOpenEditModal}
                  onDelete={(addr) => setDeletingAddress(addr)}
                  onSetDefault={handleSetDefault}
                />
              ))}
            </div>
          )}

        </div>

      </div>

      {/* Add / Edit Address Form Modal */}
      <AddressFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveAddress}
        initialData={editingAddress}
        userId={userId}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={!!deletingAddress}
        title="Hapus Alamat Tersimpan"
        message={`Apakah Anda yakin ingin menghapus alamat "${deletingAddress?.label} - ${deletingAddress?.recipientName}"? Tindakan ini tidak dapat dibatalkan.`}
        confirmText="Ya, Hapus Alamat"
        cancelText="Batal"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingAddress(null)}
      />

    </div>
  );
};
