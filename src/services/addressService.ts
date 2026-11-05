import { SavedAddress } from '../types';

const STORAGE_KEY = 'wp_saved_addresses_v1';

const INITIAL_ADDRESSES: SavedAddress[] = [
  {
    id: 'addr-nadila-1',
    userId: 'usr-customer-nadila',
    recipientName: 'Nadila Safitri',
    phone: '0812-3456-7890',
    label: 'Rumah',
    province: 'DKI Jakarta',
    city: 'Jakarta Selatan',
    district: 'Tebet',
    subdistrict: 'Tebet Barat',
    postalCode: '12810',
    streetDetails: 'Jl. Kemuning Raya No. 14, RT 03/RW 05 (Pagar hitam samping Pos Ronda RW)',
    isDefault: true,
    createdAt: '2026-10-01T08:00:00Z',
    updatedAt: '2026-10-01T08:00:00Z',
  },
  {
    id: 'addr-nadila-2',
    userId: 'usr-customer-nadila',
    recipientName: 'Nadila Safitri (Lobby Kantor)',
    phone: '0812-3456-7890',
    label: 'Kantor',
    province: 'DKI Jakarta',
    city: 'Jakarta Selatan',
    district: 'Tebet',
    subdistrict: 'Tebet Timur',
    postalCode: '12820',
    streetDetails: 'Gedung Graha Tebet Lt. 3, Ruang Operasional IT (Titip Resepsionis)',
    isDefault: false,
    createdAt: '2026-10-10T11:00:00Z',
    updatedAt: '2026-10-10T11:00:00Z',
  },
];

function loadAddresses(): SavedAddress[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveAddresses(INITIAL_ADDRESSES);
      return INITIAL_ADDRESSES;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading saved addresses:', err);
    return INITIAL_ADDRESSES;
  }
}

function saveAddresses(data: SavedAddress[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Error writing saved addresses:', err);
  }
}

let addressCache: SavedAddress[] = loadAddresses();

export const addressService = {
  getAddresses(userId?: string): SavedAddress[] {
    addressCache = loadAddresses();
    if (!userId) return [...addressCache];

    const userAddresses = addressCache.filter((a) => a.userId === userId);
    // If the user has none yet but matches demo customer email, fall back to initial demo addresses for this showcase
    if (userAddresses.length === 0 && (userId === 'usr-customer-nadila' || userId.includes('nadila'))) {
      return [...INITIAL_ADDRESSES];
    }
    return [...userAddresses];
  },

  getAddressById(id: string): SavedAddress | undefined {
    addressCache = loadAddresses();
    return addressCache.find((a) => a.id === id);
  },

  getDefaultAddress(userId?: string): SavedAddress | undefined {
    const addresses = this.getAddresses(userId);
    return addresses.find((a) => a.isDefault) || addresses[0];
  },

  addAddress(data: Omit<SavedAddress, 'id' | 'createdAt' | 'updatedAt'>): SavedAddress {
    addressCache = loadAddresses();
    const existingForUser = addressCache.filter((a) => a.userId === data.userId);

    // If marked as default or it's the user's first address, unset other default flags
    const isFirst = existingForUser.length === 0;
    const shouldBeDefault = data.isDefault || isFirst;

    if (shouldBeDefault) {
      addressCache = addressCache.map((a) =>
        a.userId === data.userId ? { ...a, isDefault: false } : a
      );
    }

    const newAddress: SavedAddress = {
      ...data,
      id: `addr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      isDefault: shouldBeDefault,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    addressCache = [newAddress, ...addressCache];
    saveAddresses(addressCache);
    return newAddress;
  },

  updateAddress(id: string, updates: Partial<SavedAddress>): SavedAddress | null {
    addressCache = loadAddresses();
    const index = addressCache.findIndex((a) => a.id === id);
    if (index === -1) return null;

    const current = addressCache[index];
    const userId = current.userId;

    // If making default, unset other addresses of same user
    if (updates.isDefault) {
      addressCache = addressCache.map((a) =>
        a.userId === userId && a.id !== id ? { ...a, isDefault: false } : a
      );
    }

    const updated: SavedAddress = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    addressCache[index] = updated;
    saveAddresses(addressCache);
    return updated;
  },

  deleteAddress(id: string): boolean {
    addressCache = loadAddresses();
    const target = addressCache.find((a) => a.id === id);
    if (!target) return false;

    const userId = target.userId;
    const wasDefault = target.isDefault;

    addressCache = addressCache.filter((a) => a.id !== id);

    // If deleted address was default, promote the first remaining address of this user
    if (wasDefault) {
      const remainingIndex = addressCache.findIndex((a) => a.userId === userId);
      if (remainingIndex !== -1) {
        addressCache[remainingIndex] = {
          ...addressCache[remainingIndex],
          isDefault: true,
          updatedAt: new Date().toISOString(),
        };
      }
    }

    saveAddresses(addressCache);
    return true;
  },

  setDefaultAddress(id: string, userId: string): boolean {
    addressCache = loadAddresses();
    let found = false;

    addressCache = addressCache.map((a) => {
      if (a.userId === userId) {
        if (a.id === id) {
          found = true;
          return { ...a, isDefault: true, updatedAt: new Date().toISOString() };
        }
        return { ...a, isDefault: false };
      }
      return a;
    });

    if (found) {
      saveAddresses(addressCache);
    }
    return found;
  },
};
