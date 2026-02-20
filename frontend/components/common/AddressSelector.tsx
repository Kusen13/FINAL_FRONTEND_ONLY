import React, { useState, useEffect } from 'react';
import { MapPin } from 'lucide-react';
import { philippineAddressData, Region, Province, City, Barangay } from '../../utils/philippineAddressData';

interface AddressSelectorProps {
  // Initial values
  initialRegion?: string;
  initialProvince?: string;
  initialCity?: string;
  initialBarangay?: string;
  initialZipCode?: string;
  
  // Callbacks
  onAddressChange: (address: {
    region: string;
    province: string;
    city: string;
    barangay: string;
    zipCode: string;
  }) => void;
  
  // Styling
  iconColor?: string;
  disabled?: boolean;
}

export const AddressSelector: React.FC<AddressSelectorProps> = ({
  initialRegion = '',
  initialProvince = '',
  initialCity = '',
  initialBarangay = '',
  initialZipCode = '',
  onAddressChange,
  iconColor = 'text-cyan-400',
  disabled = false,
}) => {
  const [selectedRegion, setSelectedRegion] = useState<string>(initialRegion);
  const [selectedProvince, setSelectedProvince] = useState<string>(initialProvince);
  const [selectedCity, setSelectedCity] = useState<string>(initialCity);
  const [selectedBarangay, setSelectedBarangay] = useState<string>(initialBarangay);
  const [selectedZipCode, setSelectedZipCode] = useState<string>(initialZipCode);

  const [availableProvinces, setAvailableProvinces] = useState<Province[]>([]);
  const [availableCities, setAvailableCities] = useState<City[]>([]);
  const [availableBarangays, setAvailableBarangays] = useState<Barangay[]>([]);
  
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize available options based on initial values (runs once on mount)
  useEffect(() => {
    if (initialRegion) {
      const region = philippineAddressData.find(r => r.name === initialRegion);
      if (region) {
        setAvailableProvinces(region.provinces);
        
        if (initialProvince) {
          const province = region.provinces.find(p => p.name === initialProvince);
          if (province) {
            setAvailableCities(province.cities);
            
            if (initialCity) {
              const city = province.cities.find(c => c.name === initialCity);
              if (city) {
                setAvailableBarangays(city.barangays);
              }
            }
          }
        }
      }
    }
    setIsInitialized(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update available provinces when region changes (after initialization)
  useEffect(() => {
    if (!isInitialized) return;
    
    if (selectedRegion) {
      const region = philippineAddressData.find(r => r.name === selectedRegion);
      if (region) {
        setAvailableProvinces(region.provinces);
      } else {
        setAvailableProvinces([]);
      }
    } else {
      setAvailableProvinces([]);
    }
    
    // Reset dependent fields
    setSelectedProvince('');
    setSelectedCity('');
    setSelectedBarangay('');
    setSelectedZipCode('');
    setAvailableCities([]);
    setAvailableBarangays([]);
  }, [selectedRegion, isInitialized]);

  // Update available cities when province changes (after initialization)
  useEffect(() => {
    if (!isInitialized) return;
    
    if (selectedProvince && availableProvinces.length > 0) {
      const province = availableProvinces.find(p => p.name === selectedProvince);
      if (province) {
        setAvailableCities(province.cities);
      } else {
        setAvailableCities([]);
      }
    } else {
      setAvailableCities([]);
    }
    
    // Reset dependent fields
    setSelectedCity('');
    setSelectedBarangay('');
    setSelectedZipCode('');
    setAvailableBarangays([]);
  }, [selectedProvince, availableProvinces, isInitialized]);

  // Update available barangays when city changes (after initialization)
  useEffect(() => {
    if (!isInitialized) return;
    
    if (selectedCity && availableCities.length > 0) {
      const city = availableCities.find(c => c.name === selectedCity);
      if (city) {
        setAvailableBarangays(city.barangays);
      } else {
        setAvailableBarangays([]);
      }
    } else {
      setAvailableBarangays([]);
    }
    
    // Reset dependent fields
    setSelectedBarangay('');
    setSelectedZipCode('');
  }, [selectedCity, availableCities, isInitialized]);

  // Update zip code when barangay changes
  useEffect(() => {
    if (selectedBarangay && availableBarangays.length > 0) {
      const barangay = availableBarangays.find(b => b.name === selectedBarangay);
      if (barangay) {
        setSelectedZipCode(barangay.zipCode);
      }
    } else {
      setSelectedZipCode('');
    }
  }, [selectedBarangay, availableBarangays]);

  // Notify parent component of address changes (only when user makes changes, not on mount)
  useEffect(() => {
    // Skip if all values are empty (initial state)
    if (!selectedRegion && !selectedProvince && !selectedCity && !selectedBarangay && !selectedZipCode) {
      return;
    }
    
    onAddressChange({
      region: selectedRegion,
      province: selectedProvince,
      city: selectedCity,
      barangay: selectedBarangay,
      zipCode: selectedZipCode,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRegion, selectedProvince, selectedCity, selectedBarangay, selectedZipCode]);

  return (
    <div className="space-y-4">
      {/* Region */}
      <div>
        <label className="text-gray-400 text-sm mb-2 flex items-center gap-2">
          <MapPin className={`w-4 h-4 ${iconColor}`} />
          Region
        </label>
        <select
          value={selectedRegion}
          onChange={(e) => setSelectedRegion(e.target.value)}
          disabled={disabled}
          className="w-full bg-[#0f1729] border border-gray-700 rounded px-4 py-3 text-white focus:border-blue-500 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <option value="">Select Region</option>
          {philippineAddressData.map((region) => (
            <option key={region.code} value={region.name}>
              {region.name}
            </option>
          ))}
        </select>
      </div>

      {/* Province */}
      <div>
        <label className="text-gray-400 text-sm mb-2 flex items-center gap-2">
          <MapPin className={`w-4 h-4 ${iconColor}`} />
          Province
        </label>
        <select
          value={selectedProvince}
          onChange={(e) => setSelectedProvince(e.target.value)}
          disabled={disabled || !selectedRegion || availableProvinces.length === 0}
          className="w-full bg-[#0f1729] border border-gray-700 rounded px-4 py-3 text-white focus:border-blue-500 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <option value="">Select Province</option>
          {availableProvinces.map((province) => (
            <option key={province.name} value={province.name}>
              {province.name}
            </option>
          ))}
        </select>
      </div>

      {/* City / Municipality */}
      <div>
        <label className="text-gray-400 text-sm mb-2 flex items-center gap-2">
          <MapPin className={`w-4 h-4 ${iconColor}`} />
          City / Municipality
        </label>
        <select
          value={selectedCity}
          onChange={(e) => setSelectedCity(e.target.value)}
          disabled={disabled || !selectedProvince || availableCities.length === 0}
          className="w-full bg-[#0f1729] border border-gray-700 rounded px-4 py-3 text-white focus:border-blue-500 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <option value="">Select City/Municipality</option>
          {availableCities.map((city) => (
            <option key={city.name} value={city.name}>
              {city.name} {city.type === 'City' ? '(City)' : '(Municipality)'}
            </option>
          ))}
        </select>
      </div>

      {/* Barangay */}
      <div>
        <label className="text-gray-400 text-sm mb-2 flex items-center gap-2">
          <MapPin className={`w-4 h-4 ${iconColor}`} />
          Barangay
        </label>
        <select
          value={selectedBarangay}
          onChange={(e) => setSelectedBarangay(e.target.value)}
          disabled={disabled || !selectedCity || availableBarangays.length === 0}
          className="w-full bg-[#0f1729] border border-gray-700 rounded px-4 py-3 text-white focus:border-blue-500 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <option value="">Select Barangay</option>
          {availableBarangays.map((barangay) => (
            <option key={barangay.name} value={barangay.name}>
              {barangay.name}
            </option>
          ))}
        </select>
      </div>

      {/* Zip Code (Auto-filled, Read-only) */}
      <div>
        <label className="text-gray-400 text-sm mb-2 flex items-center gap-2">
          <MapPin className={`w-4 h-4 ${iconColor}`} />
          Zip Code
        </label>
        <input
          type="text"
          value={selectedZipCode}
          readOnly
          placeholder="Auto-filled based on barangay"
          className="w-full bg-[#0f1729] border border-gray-700 rounded px-4 py-3 text-white focus:border-blue-500 focus:outline-none placeholder:text-gray-600 cursor-not-allowed opacity-70"
        />
      </div>
    </div>
  );
};
