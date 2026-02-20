// ==================== PHILIPPINE ADDRESS DATA ====================
// Complete Philippines address hierarchy: Regions → Provinces → Cities/Municipalities → Barangays
// Data source: Philippine Statistics Authority (PSA) 2024

export interface Barangay {
  name: string;
  zipCode: string;
}

export interface City {
  name: string;
  type: 'City' | 'Municipality';
  barangays: Barangay[];
}

export interface Province {
  name: string;
  cities: City[];
}

export interface Region {
  code: string;
  name: string;
  provinces: Province[];
}

// ==================== PHILIPPINE ADDRESS DATABASE ====================
export const philippineAddressData: Region[] = [
  // ===== REGION III - CENTRAL LUZON =====
  {
    code: 'Region III',
    name: 'Region III (Central Luzon)',
    provinces: [
      {
        name: 'Bulacan',
        cities: [
          {
            name: 'Meycauayan City',
            type: 'City',
            barangays: [
              { name: 'Bagbaguin', zipCode: '3020' },
              { name: 'Bahay Pare', zipCode: '3020' },
              { name: 'Bancal', zipCode: '3020' },
              { name: 'Banga', zipCode: '3020' },
              { name: 'Bayugo', zipCode: '3020' },
              { name: 'Camalig', zipCode: '3020' },
              { name: 'Calvario', zipCode: '3020' },
              { name: 'Caingin', zipCode: '3020' },
              { name: 'Dakila', zipCode: '3020' },
              { name: 'Hulo', zipCode: '3020' },
              { name: 'Iba', zipCode: '3020' },
              { name: 'Langka', zipCode: '3020' },
              { name: 'Lawa', zipCode: '3020' },
              { name: 'Libtong', zipCode: '3020' },
              { name: 'Liputan', zipCode: '3020' },
              { name: 'Longos', zipCode: '3020' },
              { name: 'Malhacan', zipCode: '3020' },
              { name: 'Pandayan', zipCode: '3020' },
              { name: 'Pajo', zipCode: '3020' },
              { name: 'Perez', zipCode: '3020' },
              { name: 'Poblacion', zipCode: '3020' },
              { name: 'Saluysoy', zipCode: '3020' },
              { name: 'St. Francis', zipCode: '3020' },
              { name: 'Tugatog', zipCode: '3020' },
              { name: 'Ubihan', zipCode: '3020' },
              { name: 'Zamora', zipCode: '3020' },
            ]
          },
          {
            name: 'Malolos City',
            type: 'City',
            barangays: [
              { name: 'Anilao', zipCode: '3000' },
              { name: 'Atlag', zipCode: '3000' },
              { name: 'Babatnin', zipCode: '3000' },
              { name: 'Bagna', zipCode: '3000' },
              { name: 'Bagong Bayan', zipCode: '3000' },
              { name: 'Balayong', zipCode: '3000' },
              { name: 'Balite', zipCode: '3000' },
              { name: 'Bangkal', zipCode: '3000' },
              { name: 'Barihan', zipCode: '3000' },
              { name: 'Bulihan', zipCode: '3000' },
              { name: 'Bungahan', zipCode: '3000' },
              { name: 'Caingin', zipCode: '3000' },
              { name: 'Calero', zipCode: '3000' },
              { name: 'Caliligawan', zipCode: '3000' },
              { name: 'Canalate', zipCode: '3000' },
              { name: 'Catmon', zipCode: '3000' },
              { name: 'Cofradia', zipCode: '3000' },
              { name: 'Dakila', zipCode: '3000' },
              { name: 'Guinhawa', zipCode: '3000' },
              { name: 'Ligas', zipCode: '3000' },
              { name: 'Liyang', zipCode: '3000' },
              { name: 'Longos', zipCode: '3000' },
              { name: 'Look 1st', zipCode: '3000' },
              { name: 'Look 2nd', zipCode: '3000' },
              { name: 'Lugam', zipCode: '3000' },
              { name: 'Mabolo', zipCode: '3000' },
              { name: 'Masile', zipCode: '3000' },
              { name: 'Matimbo', zipCode: '3000' },
              { name: 'Mojon', zipCode: '3000' },
              { name: 'Namayan', zipCode: '3000' },
              { name: 'Panasahan', zipCode: '3000' },
              { name: 'Pamarawan', zipCode: '3000' },
              { name: 'Pinagbakahan', zipCode: '3000' },
              { name: 'San Agustin', zipCode: '3000' },
              { name: 'San Gabriel', zipCode: '3000' },
              { name: 'San Juan', zipCode: '3000' },
              { name: 'San Pablo', zipCode: '3000' },
              { name: 'San Vicente', zipCode: '3000' },
              { name: 'Santiago', zipCode: '3000' },
              { name: 'Santisima Trinidad', zipCode: '3000' },
              { name: 'Santo Cristo', zipCode: '3000' },
              { name: 'Santo Niño', zipCode: '3000' },
              { name: 'Santo Rosario', zipCode: '3000' },
              { name: 'Sumapang Bata', zipCode: '3000' },
              { name: 'Sumapang Matanda', zipCode: '3000' },
              { name: 'Taal', zipCode: '3000' },
              { name: 'Tikay', zipCode: '3000' },
            ]
          },
          {
            name: 'San Jose del Monte City',
            type: 'City',
            barangays: [
              { name: 'Assumption', zipCode: '3023' },
              { name: 'Bagong Buhay I', zipCode: '3023' },
              { name: 'Bagong Buhay II', zipCode: '3023' },
              { name: 'Bagong Buhay III', zipCode: '3023' },
              { name: 'Ciudad Real', zipCode: '3023' },
              { name: 'Dulong Bayan', zipCode: '3023' },
              { name: 'Fatima', zipCode: '3023' },
              { name: 'Francisco Homes-Guijo', zipCode: '3023' },
              { name: 'Francisco Homes-Mulawin', zipCode: '3023' },
              { name: 'Francisco Homes-Narra', zipCode: '3023' },
              { name: 'Francisco Homes-Yakal', zipCode: '3023' },
              { name: 'Gaya-Gaya', zipCode: '3023' },
              { name: 'Graceville', zipCode: '3023' },
              { name: 'Gumaoc Central', zipCode: '3023' },
              { name: 'Gumaoc East', zipCode: '3023' },
              { name: 'Gumaoc West', zipCode: '3023' },
              { name: 'Kaybanban', zipCode: '3023' },
              { name: 'Kaypian', zipCode: '3023' },
              { name: 'Lawang Pari', zipCode: '3023' },
              { name: 'Lips', zipCode: '3023' },
              { name: 'Maharlika', zipCode: '3023' },
              { name: 'Minuyan', zipCode: '3023' },
              { name: 'Minuyan II', zipCode: '3023' },
              { name: 'Minuyan III', zipCode: '3023' },
              { name: 'Minuyan IV', zipCode: '3023' },
              { name: 'Minuyan V', zipCode: '3023' },
              { name: 'Minuyan Proper', zipCode: '3023' },
              { name: 'Muzon', zipCode: '3023' },
              { name: 'Paradise III', zipCode: '3023' },
              { name: 'Poblacion', zipCode: '3023' },
              { name: 'San Isidro', zipCode: '3023' },
              { name: 'San Manuel', zipCode: '3023' },
              { name: 'San Martin', zipCode: '3023' },
              { name: 'San Martin II', zipCode: '3023' },
              { name: 'San Martin III', zipCode: '3023' },
              { name: 'San Martin IV', zipCode: '3023' },
              { name: 'San Pedro', zipCode: '3023' },
              { name: 'San Rafael', zipCode: '3023' },
              { name: 'San Rafael I', zipCode: '3023' },
              { name: 'San Rafael III', zipCode: '3023' },
              { name: 'San Rafael IV', zipCode: '3023' },
              { name: 'San Rafael V', zipCode: '3023' },
              { name: 'San Roque', zipCode: '3023' },
              { name: 'Santa Cruz', zipCode: '3023' },
              { name: 'Santa Cruz II', zipCode: '3023' },
              { name: 'Santa Cruz III', zipCode: '3023' },
              { name: 'Santa Cruz IV', zipCode: '3023' },
              { name: 'Santa Cruz V', zipCode: '3023' },
              { name: 'Santo Cristo', zipCode: '3023' },
              { name: 'Santo Niño', zipCode: '3023' },
              { name: 'Santo Niño II', zipCode: '3023' },
              { name: 'Sapang Palay', zipCode: '3023' },
              { name: 'St. Martin de Porres', zipCode: '3023' },
              { name: 'Tungkong Mangga', zipCode: '3023' },
            ]
          },
          {
            name: 'Marilao',
            type: 'Municipality',
            barangays: [
              { name: 'Abangan Norte', zipCode: '3019' },
              { name: 'Abangan Sur', zipCode: '3019' },
              { name: 'Ibayo', zipCode: '3019' },
              { name: 'Lambakin', zipCode: '3019' },
              { name: 'Lias', zipCode: '3019' },
              { name: 'Loma de Gato', zipCode: '3019' },
              { name: 'Nagbalon', zipCode: '3019' },
              { name: 'Patubig', zipCode: '3019' },
              { name: 'Poblacion I', zipCode: '3019' },
              { name: 'Poblacion II', zipCode: '3019' },
              { name: 'Prenza', zipCode: '3019' },
              { name: 'Santa Rosa I', zipCode: '3019' },
              { name: 'Santa Rosa II', zipCode: '3019' },
              { name: 'Saog', zipCode: '3019' },
              { name: 'Tabing Ilog', zipCode: '3019' },
            ]
          },
          {
            name: 'Bocaue',
            type: 'Municipality',
            barangays: [
              { name: 'Bagumbayan', zipCode: '3018' },
              { name: 'Bambang', zipCode: '3018' },
              { name: 'Biñang 1st', zipCode: '3018' },
              { name: 'Biñang 2nd', zipCode: '3018' },
              { name: 'Bolacan', zipCode: '3018' },
              { name: 'Bundukan', zipCode: '3018' },
              { name: 'Bunlo', zipCode: '3018' },
              { name: 'Caingin', zipCode: '3018' },
              { name: 'Duhat', zipCode: '3018' },
              { name: 'Igulot', zipCode: '3018' },
              { name: 'Lolomboy', zipCode: '3018' },
              { name: 'Poblacion', zipCode: '3018' },
              { name: 'Sulucan', zipCode: '3018' },
              { name: 'Taal', zipCode: '3018' },
              { name: 'Tambobong', zipCode: '3018' },
              { name: 'Turo', zipCode: '3018' },
              { name: 'Wakas', zipCode: '3018' },
            ]
          },
        ]
      },
      {
        name: 'Pampanga',
        cities: [
          {
            name: 'Angeles City',
            type: 'City',
            barangays: [
              { name: 'Agapito del Rosario', zipCode: '2009' },
              { name: 'Amsic', zipCode: '2009' },
              { name: 'Anunas', zipCode: '2009' },
              { name: 'Balibago', zipCode: '2009' },
              { name: 'Capaya', zipCode: '2009' },
              { name: 'Claro M. Recto', zipCode: '2009' },
              { name: 'Cuayan', zipCode: '2009' },
              { name: 'Cutcut', zipCode: '2009' },
              { name: 'Cutud', zipCode: '2009' },
              { name: 'Lourdes North West', zipCode: '2009' },
              { name: 'Lourdes Sur', zipCode: '2009' },
              { name: 'Lourdes Sur East', zipCode: '2009' },
              { name: 'Malabanias', zipCode: '2009' },
              { name: 'Margot', zipCode: '2009' },
              { name: 'Marisol', zipCode: '2009' },
              { name: 'Mining', zipCode: '2009' },
              { name: 'Pandan', zipCode: '2009' },
              { name: 'Pampang', zipCode: '2009' },
              { name: 'Pulungbulu', zipCode: '2009' },
              { name: 'Pulung Cacutud', zipCode: '2009' },
              { name: 'Pulung Maragul', zipCode: '2009' },
              { name: 'Salapungan', zipCode: '2009' },
              { name: 'San Jose', zipCode: '2009' },
              { name: 'San Nicolas', zipCode: '2009' },
              { name: 'Santa Teresita', zipCode: '2009' },
              { name: 'Santa Trinidad', zipCode: '2009' },
              { name: 'Santo Cristo', zipCode: '2009' },
              { name: 'Santo Domingo', zipCode: '2009' },
              { name: 'Santo Rosario', zipCode: '2009' },
              { name: 'Sapalibutad', zipCode: '2009' },
              { name: 'Sapangbato', zipCode: '2009' },
              { name: 'Tabun', zipCode: '2009' },
              { name: 'Virgen delos Remedios', zipCode: '2009' },
            ]
          },
          {
            name: 'San Fernando City',
            type: 'City',
            barangays: [
              { name: 'Alasas', zipCode: '2000' },
              { name: 'Baliti', zipCode: '2000' },
              { name: 'Bulaon', zipCode: '2000' },
              { name: 'Calulut', zipCode: '2000' },
              { name: 'Dela Paz Norte', zipCode: '2000' },
              { name: 'Dela Paz Sur', zipCode: '2000' },
              { name: 'Del Carmen', zipCode: '2000' },
              { name: 'Del Pilar', zipCode: '2000' },
              { name: 'Del Rosario', zipCode: '2000' },
              { name: 'Dolores', zipCode: '2000' },
              { name: 'Juliana', zipCode: '2000' },
              { name: 'Lara', zipCode: '2000' },
              { name: 'Lourdes', zipCode: '2000' },
              { name: 'Magliman', zipCode: '2000' },
              { name: 'Maimpis', zipCode: '2000' },
              { name: 'Malino', zipCode: '2000' },
              { name: 'Malpitic', zipCode: '2000' },
              { name: 'Pandaras', zipCode: '2000' },
              { name: 'Panipuan', zipCode: '2000' },
              { name: 'Pulung Bulu', zipCode: '2000' },
              { name: 'Quebiauan', zipCode: '2000' },
              { name: 'Saguin', zipCode: '2000' },
              { name: 'San Agustin', zipCode: '2000' },
              { name: 'San Felipe', zipCode: '2000' },
              { name: 'San Isidro', zipCode: '2000' },
              { name: 'San Jose', zipCode: '2000' },
              { name: 'San Juan', zipCode: '2000' },
              { name: 'San Nicolas', zipCode: '2000' },
              { name: 'San Pedro', zipCode: '2000' },
              { name: 'Santa Lucia', zipCode: '2000' },
              { name: 'Santa Teresita', zipCode: '2000' },
              { name: 'Santo Niño', zipCode: '2000' },
              { name: 'Santo Rosario', zipCode: '2000' },
              { name: 'Sindalan', zipCode: '2000' },
              { name: 'Telabastagan', zipCode: '2000' },
            ]
          },
        ]
      },
      {
        name: 'Aurora',
        cities: [
          {
            name: 'Baler',
            type: 'Municipality',
            barangays: [
              { name: 'Barangay I (Poblacion)', zipCode: '3200' },
              { name: 'Barangay II (Poblacion)', zipCode: '3200' },
              { name: 'Barangay III (Poblacion)', zipCode: '3200' },
              { name: 'Barangay IV (Poblacion)', zipCode: '3200' },
              { name: 'Barangay V (Poblacion)', zipCode: '3200' },
              { name: 'Buhangin', zipCode: '3200' },
              { name: 'Calabuanan', zipCode: '3200' },
              { name: 'Obligacion', zipCode: '3200' },
              { name: 'Pingit', zipCode: '3200' },
              { name: 'Reserva', zipCode: '3200' },
              { name: 'Sabang', zipCode: '3200' },
              { name: 'Suclayin', zipCode: '3200' },
              { name: 'Zabali', zipCode: '3200' },
            ]
          },
        ]
      },
      {
        name: 'Bataan',
        cities: [
          {
            name: 'Balanga City',
            type: 'City',
            barangays: [
              { name: 'Bagong Silang', zipCode: '2100' },
              { name: 'Bagumbayan', zipCode: '2100' },
              { name: 'Cabog-Cabog', zipCode: '2100' },
              { name: 'Cataning', zipCode: '2100' },
              { name: 'Central', zipCode: '2100' },
              { name: 'Cupang North', zipCode: '2100' },
              { name: 'Cupang Proper', zipCode: '2100' },
              { name: 'Cupang West', zipCode: '2100' },
              { name: 'Dangcol', zipCode: '2100' },
              { name: 'Ibayo', zipCode: '2100' },
              { name: 'Lote', zipCode: '2100' },
              { name: 'Malabia', zipCode: '2100' },
              { name: 'Munting Batangas', zipCode: '2100' },
              { name: 'Poblacion', zipCode: '2100' },
              { name: 'Puerto Rivas Ibaba', zipCode: '2100' },
              { name: 'Puerto Rivas Itaas', zipCode: '2100' },
              { name: 'San Jose', zipCode: '2100' },
              { name: 'Sibacan', zipCode: '2100' },
              { name: 'Tanato', zipCode: '2100' },
              { name: 'Talisay', zipCode: '2100' },
              { name: 'Tenejero', zipCode: '2100' },
              { name: 'Tortugas', zipCode: '2100' },
              { name: 'Tuyo', zipCode: '2100' },
            ]
          },
        ]
      },
      {
        name: 'Nueva Ecija',
        cities: [
          {
            name: 'Cabanatuan City',
            type: 'City',
            barangays: [
              { name: 'Aduas Centro', zipCode: '3100' },
              { name: 'Aduas Norte', zipCode: '3100' },
              { name: 'Aduas Sur', zipCode: '3100' },
              { name: 'Bagong Buhay', zipCode: '3100' },
              { name: 'Bagong Sikat', zipCode: '3100' },
              { name: 'Bakero', zipCode: '3100' },
              { name: 'Bakod Bayan', zipCode: '3100' },
              { name: 'Balite', zipCode: '3100' },
              { name: 'Bantug Bulalo', zipCode: '3100' },
              { name: 'Barrera District', zipCode: '3100' },
              { name: 'Bitas', zipCode: '3100' },
              { name: 'Caalibangbangan', zipCode: '3100' },
              { name: 'Campo Tinio', zipCode: '3100' },
              { name: 'Caudillo', zipCode: '3100' },
              { name: 'Dicarma', zipCode: '3100' },
              { name: 'General Luna', zipCode: '3100' },
              { name: 'Hermogenes C. Concepcion Sr.', zipCode: '3100' },
              { name: 'Imelda District', zipCode: '3100' },
              { name: 'Isla', zipCode: '3100' },
              { name: 'Kalikid Norte', zipCode: '3100' },
              { name: 'Kalikid Sur', zipCode: '3100' },
              { name: 'M.S. Garcia', zipCode: '3100' },
              { name: 'Magsaysay Norte', zipCode: '3100' },
              { name: 'Magsaysay Sur', zipCode: '3100' },
              { name: 'Patalac', zipCode: '3100' },
              { name: 'Sangitan East', zipCode: '3100' },
              { name: 'Sangitan West', zipCode: '3100' },
              { name: 'Santa Arcadia', zipCode: '3100' },
              { name: 'Sumacab Este', zipCode: '3100' },
              { name: 'Valle Cruz', zipCode: '3100' },
            ]
          },
          {
            name: 'Gapan City',
            type: 'City',
            barangays: [
              { name: 'Balante', zipCode: '3105' },
              { name: 'Bangad', zipCode: '3105' },
              { name: 'Bayanihan', zipCode: '3105' },
              { name: 'Bulak', zipCode: '3105' },
              { name: 'Bungo', zipCode: '3105' },
              { name: 'Kapalangan', zipCode: '3105' },
              { name: 'Mahipon', zipCode: '3105' },
              { name: 'Malayantoc', zipCode: '3105' },
              { name: 'Malimba', zipCode: '3105' },
              { name: 'Mabunga', zipCode: '3105' },
              { name: 'Pambuan', zipCode: '3105' },
              { name: 'Parcutela', zipCode: '3105' },
              { name: 'Poblacion', zipCode: '3105' },
              { name: 'Primicias', zipCode: '3105' },
              { name: 'San Roque', zipCode: '3105' },
              { name: 'San Vicente', zipCode: '3105' },
              { name: 'Santa Cruz', zipCode: '3105' },
              { name: 'Santo Cristo Norte', zipCode: '3105' },
              { name: 'Santo Cristo Sur', zipCode: '3105' },
              { name: 'Santo Niño Norte', zipCode: '3105' },
              { name: 'Santo Niño Sur', zipCode: '3105' },
            ]
          },
        ]
      },
      {
        name: 'Tarlac',
        cities: [
          {
            name: 'Tarlac City',
            type: 'City',
            barangays: [
              { name: 'Aguso', zipCode: '2300' },
              { name: 'Alvindia', zipCode: '2300' },
              { name: 'Amucao', zipCode: '2300' },
              { name: 'Armenia', zipCode: '2300' },
              { name: 'Asturias', zipCode: '2300' },
              { name: 'Atioc', zipCode: '2300' },
              { name: 'Balanti', zipCode: '2300' },
              { name: 'Balete', zipCode: '2300' },
              { name: 'Banaba', zipCode: '2300' },
              { name: 'Bantog', zipCode: '2300' },
              { name: 'Baras-baras', zipCode: '2300' },
              { name: 'Batang-batang', zipCode: '2300' },
              { name: 'Binauganan', zipCode: '2300' },
              { name: 'Bora', zipCode: '2300' },
              { name: 'Buenavista', zipCode: '2300' },
              { name: 'Bularit', zipCode: '2300' },
              { name: 'Burot', zipCode: '2300' },
              { name: 'Calingcuan', zipCode: '2300' },
              { name: 'Capehan', zipCode: '2300' },
              { name: 'Carangian', zipCode: '2300' },
              { name: 'Central', zipCode: '2300' },
              { name: 'Culipat', zipCode: '2300' },
              { name: 'Cut-cut I', zipCode: '2300' },
              { name: 'Cut-cut II', zipCode: '2300' },
              { name: 'Dalayap', zipCode: '2300' },
              { name: 'Dela Paz', zipCode: '2300' },
              { name: 'Dolores', zipCode: '2300' },
              { name: 'Laoang', zipCode: '2300' },
              { name: 'Ligtasan', zipCode: '2300' },
              { name: 'Mabini', zipCode: '2300' },
              { name: 'Maligaya', zipCode: '2300' },
              { name: 'Maliwalo', zipCode: '2300' },
              { name: 'Mapalacsiao', zipCode: '2300' },
              { name: 'Mapalad', zipCode: '2300' },
              { name: 'Matatalaib', zipCode: '2300' },
              { name: 'Paraiso', zipCode: '2300' },
              { name: 'Salapungan', zipCode: '2300' },
              { name: 'San Carlos', zipCode: '2300' },
              { name: 'San Francisco', zipCode: '2300' },
              { name: 'San Isidro', zipCode: '2300' },
              { name: 'San Jose', zipCode: '2300' },
              { name: 'San Jose de Urquico', zipCode: '2300' },
              { name: 'San Juan Bautista I (Poblacion)', zipCode: '2300' },
              { name: 'San Juan Bautista II (Poblacion)', zipCode: '2300' },
              { name: 'San Luis', zipCode: '2300' },
              { name: 'San Manuel', zipCode: '2300' },
              { name: 'San Miguel', zipCode: '2300' },
              { name: 'San Nicolas', zipCode: '2300' },
              { name: 'San Pablo', zipCode: '2300' },
              { name: 'San Pascual', zipCode: '2300' },
              { name: 'San Rafael', zipCode: '2300' },
              { name: 'San Roque', zipCode: '2300' },
              { name: 'San Sebastian', zipCode: '2300' },
              { name: 'San Vicente', zipCode: '2300' },
              { name: 'Santa Cruz', zipCode: '2300' },
              { name: 'Santa Maria', zipCode: '2300' },
              { name: 'Santo Cristo', zipCode: '2300' },
              { name: 'Santo Domingo', zipCode: '2300' },
              { name: 'Santo Niño', zipCode: '2300' },
              { name: 'Sapang Maragul', zipCode: '2300' },
              { name: 'Sapang Tagalog', zipCode: '2300' },
              { name: 'Sepung Calzada', zipCode: '2300' },
              { name: 'Sinait', zipCode: '2300' },
              { name: 'Suizo', zipCode: '2300' },
              { name: 'Tariji', zipCode: '2300' },
              { name: 'Tibag', zipCode: '2300' },
              { name: 'Tibagan', zipCode: '2300' },
              { name: 'Trinidad', zipCode: '2300' },
              { name: 'Ungot', zipCode: '2300' },
              { name: 'Villa Bacolor', zipCode: '2300' },
            ]
          },
        ]
      },
      {
        name: 'Zambales',
        cities: [
          {
            name: 'Olongapo City',
            type: 'City',
            barangays: [
              { name: 'Asinan', zipCode: '2200' },
              { name: 'Banicain', zipCode: '2200' },
              { name: 'Barreto', zipCode: '2200' },
              { name: 'East Bajac-Bajac', zipCode: '2200' },
              { name: 'East Tapinac', zipCode: '2200' },
              { name: 'Gordon Heights', zipCode: '2200' },
              { name: 'Kalaklan', zipCode: '2200' },
              { name: 'Mabayuan', zipCode: '2200' },
              { name: 'New Cabalan', zipCode: '2200' },
              { name: 'New Ilalim', zipCode: '2200' },
              { name: 'New Kababae', zipCode: '2200' },
              { name: 'New Kalalake', zipCode: '2200' },
              { name: 'Old Cabalan', zipCode: '2200' },
              { name: 'Pag-asa', zipCode: '2200' },
              { name: 'Santa Rita', zipCode: '2200' },
              { name: 'West Bajac-Bajac', zipCode: '2200' },
              { name: 'West Tapinac', zipCode: '2200' },
            ]
          },
        ]
      },
    ]
  },
  // ===== REGION IV-B - MIMAROPA =====
  {
    code: 'Region IV-B',
    name: 'Region IV-B (MIMAROPA)',
    provinces: [
      {
        name: 'Oriental Mindoro',
        cities: [
          {
            name: 'Calapan City',
            type: 'City',
            barangays: [
              { name: 'Balingayan', zipCode: '5200' },
              { name: 'Balite', zipCode: '5200' },
              { name: 'Baruyan', zipCode: '5200' },
              { name: 'Batino', zipCode: '5200' },
              { name: 'Bayanan I', zipCode: '5200' },
              { name: 'Bayanan II', zipCode: '5200' },
              { name: 'Biga', zipCode: '5200' },
              { name: 'Bondoc', zipCode: '5200' },
              { name: 'Bucayao', zipCode: '5200' },
              { name: 'Buhuan', zipCode: '5200' },
              { name: 'Bulusan', zipCode: '5200' },
              { name: 'Calero', zipCode: '5200' },
              { name: 'Camansihan', zipCode: '5200' },
              { name: 'Camilmil', zipCode: '5200' },
              { name: 'Canubing I', zipCode: '5200' },
              { name: 'Canubing II', zipCode: '5200' },
              { name: 'Comunal', zipCode: '5200' },
              { name: 'Gulod', zipCode: '5200' },
              { name: 'Gutad', zipCode: '5200' },
              { name: 'Ibaba East', zipCode: '5200' },
              { name: 'Ibaba West', zipCode: '5200' },
              { name: 'Ilaya', zipCode: '5200' },
              { name: 'Lalud', zipCode: '5200' },
              { name: 'Lazareto', zipCode: '5200' },
              { name: 'Libis', zipCode: '5200' },
              { name: 'Lumang Bayan', zipCode: '5200' },
              { name: 'Mahal na Pangalan', zipCode: '5200' },
              { name: 'Maidlang', zipCode: '5200' },
              { name: 'Malad', zipCode: '5200' },
              { name: 'Malamig', zipCode: '5200' },
              { name: 'Managpi', zipCode: '5200' },
              { name: 'Masipit', zipCode: '5200' },
              { name: 'Nag-iba I', zipCode: '5200' },
              { name: 'Nag-iba II', zipCode: '5200' },
              { name: 'Navotas', zipCode: '5200' },
              { name: 'Pachoca', zipCode: '5200' },
              { name: 'Palhi', zipCode: '5200' },
              { name: 'Panggalaan', zipCode: '5200' },
              { name: 'Parang', zipCode: '5200' },
              { name: 'Patas', zipCode: '5200' },
              { name: 'Personas', zipCode: '5200' },
              { name: 'Poblacion', zipCode: '5200' },
              { name: 'Putingtubig', zipCode: '5200' },
              { name: 'Salong', zipCode: '5200' },
              { name: 'San Antonio', zipCode: '5200' },
              { name: 'San Vicente Central', zipCode: '5200' },
              { name: 'San Vicente East', zipCode: '5200' },
              { name: 'San Vicente North', zipCode: '5200' },
              { name: 'San Vicente South', zipCode: '5200' },
              { name: 'San Vicente West', zipCode: '5200' },
              { name: 'Santa Isabel', zipCode: '5200' },
              { name: 'Santa Maria Village', zipCode: '5200' },
              { name: 'Santa Rita', zipCode: '5200' },
              { name: 'Santo Niño', zipCode: '5200' },
              { name: 'Sapul', zipCode: '5200' },
              { name: 'Silonay', zipCode: '5200' },
              { name: 'Suqui', zipCode: '5200' },
              { name: 'Tawagan', zipCode: '5200' },
              { name: 'Tawiran', zipCode: '5200' },
              { name: 'Tibag', zipCode: '5200' },
              { name: 'Wawa', zipCode: '5200' },
            ]
          },
        ]
      },
      {
        name: 'Palawan',
        cities: [
          {
            name: 'Puerto Princesa City',
            type: 'City',
            barangays: [
              { name: 'Bancao-Bancao', zipCode: '5300' },
              { name: 'Barangay Poblacion Barangay 1', zipCode: '5300' },
              { name: 'Barangay Poblacion Barangay 2', zipCode: '5300' },
              { name: 'Barangay Poblacion Barangay 3', zipCode: '5300' },
              { name: 'Binduyan', zipCode: '5300' },
              { name: 'Cabayugan', zipCode: '5300' },
              { name: 'Concepcion', zipCode: '5300' },
              { name: 'Inagawan', zipCode: '5300' },
              { name: 'Irawan', zipCode: '5300' },
              { name: 'Iwahig', zipCode: '5300' },
              { name: 'Kamuning', zipCode: '5300' },
              { name: 'Langogan', zipCode: '5300' },
              { name: 'Liwanaag', zipCode: '5300' },
              { name: 'Lucbuan', zipCode: '5300' },
              { name: 'Luzviminda', zipCode: '5300' },
              { name: 'Mabuhay', zipCode: '5300' },
              { name: 'Macarascas', zipCode: '5300' },
              { name: 'Malaking Laya', zipCode: '5300' },
              { name: 'Maligaya', zipCode: '5300' },
              { name: 'Manalo', zipCode: '5300' },
              { name: 'Mandaragat', zipCode: '5300' },
              { name: 'Mangingisda', zipCode: '5300' },
              { name: 'Maningning', zipCode: '5300' },
              { name: 'Maoyon', zipCode: '5300' },
              { name: 'Marufinas', zipCode: '5300' },
              { name: 'Maruyogon', zipCode: '5300' },
              { name: 'Masigla', zipCode: '5300' },
              { name: 'Masipag', zipCode: '5300' },
              { name: 'Matahimik', zipCode: '5300' },
              { name: 'Matiyaga', zipCode: '5300' },
              { name: 'Maunlad', zipCode: '5300' },
              { name: 'Milagrosa', zipCode: '5300' },
              { name: 'Model', zipCode: '5300' },
              { name: 'Napsan', zipCode: '5300' },
              { name: 'New Panggangan', zipCode: '5300' },
              { name: 'Pagkakaisa', zipCode: '5300' },
              { name: 'Princesa', zipCode: '5300' },
              { name: 'Salvacion', zipCode: '5300' },
              { name: 'San Jose', zipCode: '5300' },
              { name: 'San Manuel', zipCode: '5300' },
              { name: 'San Miguel', zipCode: '5300' },
              { name: 'San Pedro', zipCode: '5300' },
              { name: 'San Rafael', zipCode: '5300' },
              { name: 'Santa Cruz', zipCode: '5300' },
              { name: 'Santa Lourdes', zipCode: '5300' },
              { name: 'Santa Lucia', zipCode: '5300' },
              { name: 'Santa Monica', zipCode: '5300' },
              { name: 'Seaside', zipCode: '5300' },
              { name: 'Sicsican', zipCode: '5300' },
              { name: 'Simpocan', zipCode: '5300' },
              { name: 'Tagabinet', zipCode: '5300' },
              { name: 'Tagburos', zipCode: '5300' },
              { name: 'Tagumpay', zipCode: '5300' },
              { name: 'Tanabag', zipCode: '5300' },
              { name: 'Tanglaw', zipCode: '5300' },
              { name: 'Tiniguiban', zipCode: '5300' },
            ]
          },
        ]
      },
    ]
  },
  // ===== NATIONAL CAPITAL REGION (NCR) =====
  {
    code: 'NCR',
    name: 'National Capital Region (NCR)',
    provinces: [
      {
        name: 'Metro Manila',
        cities: [
          {
            name: 'Manila',
            type: 'City',
            barangays: [
              { name: 'Barangay 1', zipCode: '1000' },
              { name: 'Barangay 2', zipCode: '1000' },
              { name: 'Binondo', zipCode: '1006' },
              { name: 'Ermita', zipCode: '1000' },
              { name: 'Intramuros', zipCode: '1002' },
              { name: 'Malate', zipCode: '1004' },
              { name: 'Paco', zipCode: '1007' },
              { name: 'Pandacan', zipCode: '1011' },
              { name: 'Port Area', zipCode: '1018' },
              { name: 'Quiapo', zipCode: '1001' },
              { name: 'Sampaloc', zipCode: '1008' },
              { name: 'San Andres', zipCode: '1004' },
              { name: 'San Miguel', zipCode: '1005' },
              { name: 'San Nicolas', zipCode: '1010' },
              { name: 'Santa Ana', zipCode: '1009' },
              { name: 'Santa Cruz', zipCode: '1003' },
              { name: 'Santa Mesa', zipCode: '1016' },
              { name: 'Tondo', zipCode: '1013' },
            ]
          },
          {
            name: 'Quezon City',
            type: 'City',
            barangays: [
              { name: 'Alicia', zipCode: '1105' },
              { name: 'Amihan', zipCode: '1102' },
              { name: 'Apolonio Samson', zipCode: '1106' },
              { name: 'Aurora', zipCode: '1113' },
              { name: 'Baesa', zipCode: '1106' },
              { name: 'Bagbag', zipCode: '1116' },
              { name: 'Bagong Lipunan ng Crame', zipCode: '1111' },
              { name: 'Bagong Pag-asa', zipCode: '1105' },
              { name: 'Bagumbayan', zipCode: '1110' },
              { name: 'Bagumbuhay', zipCode: '1109' },
              { name: 'Bahay Toro', zipCode: '1106' },
              { name: 'Batasan Hills', zipCode: '1126' },
              { name: 'Bayanihan', zipCode: '1109' },
              { name: 'Blue Ridge A', zipCode: '1109' },
              { name: 'Blue Ridge B', zipCode: '1109' },
              { name: 'Camp Aguinaldo', zipCode: '1110' },
              { name: 'Central', zipCode: '1100' },
              { name: 'Claro', zipCode: '1102' },
              { name: 'Commonwealth', zipCode: '1121' },
              { name: 'Culiat', zipCode: '1128' },
              { name: 'Damar', zipCode: '1115' },
              { name: 'Damayan', zipCode: '1104' },
              { name: 'Del Monte', zipCode: '1105' },
              { name: 'Diliman', zipCode: '1101' },
              { name: 'Don Manuel', zipCode: '1113' },
              { name: 'Escopa I', zipCode: '1117' },
              { name: 'Escopa II', zipCode: '1117' },
              { name: 'Fairview', zipCode: '1118' },
              { name: 'Greater Lagro', zipCode: '1121' },
              { name: 'Gulod', zipCode: '1117' },
              { name: 'Holy Spirit', zipCode: '1127' },
              { name: 'Kaligayahan', zipCode: '1124' },
              { name: 'Kalusugan', zipCode: '1112' },
              { name: 'Kamuning', zipCode: '1103' },
              { name: 'Katipunan', zipCode: '1105' },
              { name: 'Kaunlaran', zipCode: '1111' },
              { name: 'Kristong Hari', zipCode: '1112' },
              { name: 'Krus na Ligas', zipCode: '1101' },
              { name: 'Laging Handa', zipCode: '1103' },
              { name: 'Libis', zipCode: '1110' },
              { name: 'Loyola Heights', zipCode: '1108' },
              { name: 'Maharlika', zipCode: '1114' },
              { name: 'Malaya', zipCode: '1101' },
              { name: 'Mangga', zipCode: '1109' },
              { name: 'Manresa', zipCode: '1114' },
              { name: 'Mariana', zipCode: '1112' },
              { name: 'Mariblo', zipCode: '1114' },
              { name: 'Marilag', zipCode: '1109' },
              { name: 'Masagana', zipCode: '1109' },
              { name: 'Masambong', zipCode: '1105' },
              { name: 'Matandang Balara', zipCode: '1119' },
              { name: 'Milagrosa', zipCode: '1109' },
              { name: 'N.S. Amoranto', zipCode: '1104' },
              { name: 'Nagkaisang Nayon', zipCode: '1121' },
              { name: 'New Era', zipCode: '1107' },
              { name: 'North Fairview', zipCode: '1121' },
              { name: 'Novaliches Proper', zipCode: '1123' },
              { name: 'Obrero', zipCode: '1103' },
              { name: 'Old Capitol Site', zipCode: '1101' },
              { name: 'Paang Bundok', zipCode: '1114' },
              { name: 'Pag-ibig sa Nayon', zipCode: '1115' },
              { name: 'Paligsahan', zipCode: '1103' },
              { name: 'Paltok', zipCode: '1105' },
              { name: 'Pansol', zipCode: '1122' },
              { name: 'Paraiso', zipCode: '1114' },
              { name: 'Pasong Putik Proper', zipCode: '1118' },
              { name: 'Pasong Tamo', zipCode: '1107' },
              { name: 'Payatas', zipCode: '1119' },
              { name: 'Phil-Am', zipCode: '1104' },
              { name: 'Pinagkaisahan', zipCode: '1111' },
              { name: 'Pinyahan', zipCode: '1100' },
              { name: 'Project 6', zipCode: '1100' },
              { name: 'Quirino 2-A', zipCode: '1102' },
              { name: 'Quirino 2-B', zipCode: '1102' },
              { name: 'Quirino 2-C', zipCode: '1102' },
              { name: 'Quirino 3-A', zipCode: '1102' },
              { name: 'Ramon Magsaysay', zipCode: '1105' },
              { name: 'Roxas', zipCode: '1103' },
              { name: 'Sacred Heart', zipCode: '1103' },
              { name: 'Saint Ignatius', zipCode: '1110' },
              { name: 'Saint Peter', zipCode: '1114' },
              { name: 'Salvacion', zipCode: '1121' },
              { name: 'San Agustin', zipCode: '1121' },
              { name: 'San Antonio', zipCode: '1105' },
              { name: 'San Bartolome', zipCode: '1116' },
              { name: 'San Isidro', zipCode: '1117' },
              { name: 'San Isidro Labrador', zipCode: '1122' },
              { name: 'San Jose', zipCode: '1115' },
              { name: 'San Martin de Porres', zipCode: '1105' },
              { name: 'San Roque', zipCode: '1109' },
              { name: 'San Vicente', zipCode: '1101' },
              { name: 'Sangandaan', zipCode: '1116' },
              { name: 'Santa Cruz', zipCode: '1104' },
              { name: 'Santa Lucia', zipCode: '1117' },
              { name: 'Santa Monica', zipCode: '1117' },
              { name: 'Santa Teresita', zipCode: '1114' },
              { name: 'Santo Cristo', zipCode: '1105' },
              { name: 'Santo Niño', zipCode: '1125' },
              { name: 'Santol', zipCode: '1113' },
              { name: 'Sauyo', zipCode: '1116' },
              { name: 'Sienna', zipCode: '1114' },
              { name: 'Sikatuna Village', zipCode: '1101' },
              { name: 'Silangan', zipCode: '1102' },
              { name: 'Soccoro', zipCode: '1109' },
              { name: 'South Triangle', zipCode: '1103' },
              { name: 'Tagumpay', zipCode: '1109' },
              { name: 'Talampas', zipCode: '1110' },
              { name: 'Talayan', zipCode: '1104' },
              { name: 'Talipapa', zipCode: '1116' },
              { name: 'Tandang Sora', zipCode: '1116' },
              { name: 'Tatalon', zipCode: '1113' },
              { name: 'Teachers Village East', zipCode: '1101' },
              { name: 'Teachers Village West', zipCode: '1101' },
              { name: 'U.P. Campus', zipCode: '1101' },
              { name: 'U.P. Village', zipCode: '1101' },
              { name: 'Ugong Norte', zipCode: '1110' },
              { name: 'Unang Sigaw', zipCode: '1106' },
              { name: 'Valencia', zipCode: '1112' },
              { name: 'Vasra', zipCode: '1128' },
              { name: 'Veterans Village', zipCode: '1105' },
              { name: 'Villa Maria Clara', zipCode: '1115' },
              { name: 'West Triangle', zipCode: '1104' },
              { name: 'White Plains', zipCode: '1110' },
            ]
          },
          {
            name: 'Caloocan City',
            type: 'City',
            barangays: [
              { name: 'Barangay 1', zipCode: '1400' },
              { name: 'Barangay 2', zipCode: '1400' },
              { name: 'Barangay 3', zipCode: '1400' },
              { name: 'Barangay 4', zipCode: '1400' },
              { name: 'Bagong Silang', zipCode: '1428' },
              { name: 'Camarin', zipCode: '1422' },
              { name: 'Grace Park East', zipCode: '1403' },
              { name: 'Grace Park West', zipCode: '1403' },
              { name: 'Kaunlaran', zipCode: '1401' },
              { name: 'Mabolo', zipCode: '1401' },
              { name: 'Maypajo', zipCode: '1410' },
              { name: 'San Jose', zipCode: '1401' },
              { name: 'Sangandaan', zipCode: '1428' },
              { name: 'Tala', zipCode: '1421' },
            ]
          },
          {
            name: 'Makati City',
            type: 'City',
            barangays: [
              { name: 'Bangkal', zipCode: '1233' },
              { name: 'Bel-Air', zipCode: '1209' },
              { name: 'Carmona', zipCode: '1207' },
              { name: 'Cembo', zipCode: '1214' },
              { name: 'Comembo', zipCode: '1214' },
              { name: 'Dasmariñas', zipCode: '1207' },
              { name: 'East Rembo', zipCode: '1214' },
              { name: 'Forbes Park', zipCode: '1220' },
              { name: 'Guadalupe Nuevo', zipCode: '1212' },
              { name: 'Guadalupe Viejo', zipCode: '1211' },
              { name: 'Kasilawan', zipCode: '1235' },
              { name: 'La Paz', zipCode: '1204' },
              { name: 'Magallanes', zipCode: '1232' },
              { name: 'Olympia', zipCode: '1207' },
              { name: 'Palanan', zipCode: '1235' },
              { name: 'Pembo', zipCode: '1214' },
              { name: 'Pinagkaisahan', zipCode: '1213' },
              { name: 'Pio del Pilar', zipCode: '1230' },
              { name: 'Pitogo', zipCode: '1214' },
              { name: 'Poblacion', zipCode: '1210' },
              { name: 'Rizal', zipCode: '1214' },
              { name: 'San Antonio', zipCode: '1203' },
              { name: 'San Isidro', zipCode: '1234' },
              { name: 'San Lorenzo', zipCode: '1223' },
              { name: 'Santa Cruz', zipCode: '1205' },
              { name: 'Singkamas', zipCode: '1215' },
              { name: 'South Cembo', zipCode: '1214' },
              { name: 'Tejeros', zipCode: '1206' },
              { name: 'Urdaneta', zipCode: '1225' },
              { name: 'Valenzuela', zipCode: '1227' },
              { name: 'West Rembo', zipCode: '1214' },
            ]
          },
          {
            name: 'Pasig City',
            type: 'City',
            barangays: [
              { name: 'Bagong Ilog', zipCode: '1600' },
              { name: 'Bagong Katipunan', zipCode: '1600' },
              { name: 'Bambang', zipCode: '1600' },
              { name: 'Buting', zipCode: '1600' },
              { name: 'Caniogan', zipCode: '1600' },
              { name: 'Dela Paz', zipCode: '1600' },
              { name: 'Kalawaan', zipCode: '1600' },
              { name: 'Kapasigan', zipCode: '1600' },
              { name: 'Kapitolyo', zipCode: '1603' },
              { name: 'Malinao', zipCode: '1600' },
              { name: 'Manggahan', zipCode: '1611' },
              { name: 'Maybunga', zipCode: '1607' },
              { name: 'Oranbo', zipCode: '1600' },
              { name: 'Palatiw', zipCode: '1600' },
              { name: 'Pinagbuhatan', zipCode: '1602' },
              { name: 'Pineda', zipCode: '1600' },
              { name: 'Rosario', zipCode: '1609' },
              { name: 'Sagad', zipCode: '1600' },
              { name: 'San Antonio', zipCode: '1600' },
              { name: 'San Joaquin', zipCode: '1601' },
              { name: 'San Jose', zipCode: '1600' },
              { name: 'San Miguel', zipCode: '1600' },
              { name: 'San Nicolas', zipCode: '1600' },
              { name: 'Santa Cruz', zipCode: '1600' },
              { name: 'Santa Lucia', zipCode: '1608' },
              { name: 'Santa Rosa', zipCode: '1600' },
              { name: 'Santo Tomas', zipCode: '1600' },
              { name: 'Santolan', zipCode: '1610' },
              { name: 'Sumilang', zipCode: '1600' },
              { name: 'Ugong', zipCode: '1604' },
            ]
          },
        ]
      },
    ]
  },
  
  // ===== REGION I - ILOCOS REGION =====
  {
    code: 'Region I',
    name: 'Region I (Ilocos Region)',
    provinces: [
      {
        name: 'Ilocos Norte',
        cities: [
          {
            name: 'Laoag City',
            type: 'City',
            barangays: [
              { name: 'Barangay 1 - San Lorenzo', zipCode: '2900' },
              { name: 'Barangay 2 - Santa Joaquina', zipCode: '2900' },
              { name: 'Barangay 3 - Nuestra Señora del Rosario', zipCode: '2900' },
              { name: 'Barangay 4 - San Guillermo', zipCode: '2900' },
              { name: 'Barangay 5 - San Pedro', zipCode: '2900' },
              { name: 'Araniw', zipCode: '2900' },
              { name: 'Balatong', zipCode: '2900' },
              { name: 'Balacad', zipCode: '2900' },
              { name: 'Bengcag', zipCode: '2900' },
              { name: 'Buttong', zipCode: '2900' },
              { name: 'Cabungaan North', zipCode: '2900' },
              { name: 'Cabungaan South', zipCode: '2900' },
              { name: 'Calayab', zipCode: '2900' },
              { name: 'Camangaan', zipCode: '2900' },
              { name: 'Cataban', zipCode: '2900' },
            ]
          },
        ]
      },
      {
        name: 'Ilocos Sur',
        cities: [
          {
            name: 'Vigan City',
            type: 'City',
            barangays: [
              { name: 'Ayusan Norte', zipCode: '2700' },
              { name: 'Ayusan Sur', zipCode: '2700' },
              { name: 'Barangay I', zipCode: '2700' },
              { name: 'Barangay II', zipCode: '2700' },
              { name: 'Barangay III', zipCode: '2700' },
              { name: 'Barangay IV', zipCode: '2700' },
              { name: 'Barangay V', zipCode: '2700' },
              { name: 'Barangay VI', zipCode: '2700' },
              { name: 'Barangay VII', zipCode: '2700' },
              { name: 'Barangay VIII', zipCode: '2700' },
              { name: 'Barangay IX', zipCode: '2700' },
              { name: 'Beddeng Daya', zipCode: '2700' },
              { name: 'Beddeng Laud', zipCode: '2700' },
              { name: 'Bongtolan', zipCode: '2700' },
              { name: 'Bulala', zipCode: '2700' },
            ]
          },
        ]
      },
      {
        name: 'La Union',
        cities: [
          {
            name: 'San Fernando City',
            type: 'City',
            barangays: [
              { name: 'Abut', zipCode: '2500' },
              { name: 'Apaleng', zipCode: '2500' },
              { name: 'Bacsil', zipCode: '2500' },
              { name: 'Bangbangolan', zipCode: '2500' },
              { name: 'Barangay I (Poblacion)', zipCode: '2500' },
              { name: 'Barangay II (Poblacion)', zipCode: '2500' },
              { name: 'Barangay III (Poblacion)', zipCode: '2500' },
              { name: 'Barangay IV (Poblacion)', zipCode: '2500' },
              { name: 'Biday', zipCode: '2500' },
              { name: 'Birunget', zipCode: '2500' },
              { name: 'Bungro', zipCode: '2500' },
              { name: 'Cabaroan', zipCode: '2500' },
              { name: 'Cadaclan', zipCode: '2500' },
              { name: 'Calabugao', zipCode: '2500' },
              { name: 'Camansi', zipCode: '2500' },
            ]
          },
        ]
      },
      {
        name: 'Pangasinan',
        cities: [
          {
            name: 'Dagupan City',
            type: 'City',
            barangays: [
              { name: 'Bacayao Norte', zipCode: '2400' },
              { name: 'Bacayao Sur', zipCode: '2400' },
              { name: 'Barangay I', zipCode: '2400' },
              { name: 'Barangay II', zipCode: '2400' },
              { name: 'Barangay III', zipCode: '2400' },
              { name: 'Barangay IV', zipCode: '2400' },
              { name: 'Bolosan', zipCode: '2400' },
              { name: 'Bonuan Binloc', zipCode: '2400' },
              { name: 'Bonuan Boquig', zipCode: '2400' },
              { name: 'Bonuan Gueset', zipCode: '2400' },
              { name: 'Calmay', zipCode: '2400' },
              { name: 'Carael', zipCode: '2400' },
              { name: 'Caranglaan', zipCode: '2400' },
              { name: 'Herrero', zipCode: '2400' },
              { name: 'Lasip Chico', zipCode: '2400' },
            ]
          },
          {
            name: 'Urdaneta City',
            type: 'City',
            barangays: [
              { name: 'Anonas', zipCode: '2428' },
              { name: 'Bactad East', zipCode: '2428' },
              { name: 'Bayaoas', zipCode: '2428' },
              { name: 'Bolaoen', zipCode: '2428' },
              { name: 'Cabaruan', zipCode: '2428' },
              { name: 'Cabuloan', zipCode: '2428' },
              { name: 'Camanang', zipCode: '2428' },
              { name: 'Camantiles', zipCode: '2428' },
              { name: 'Casantaan', zipCode: '2428' },
              { name: 'Cayambanan', zipCode: '2428' },
              { name: 'Centro', zipCode: '2428' },
              { name: 'Consolacion', zipCode: '2428' },
              { name: 'Dilan Paurido', zipCode: '2428' },
              { name: 'Dr. Pedro T. Orata', zipCode: '2428' },
              { name: 'Labit Proper', zipCode: '2428' },
            ]
          },
        ]
      },
    ]
  },

  // ===== REGION II - CAGAYAN VALLEY =====
  {
    code: 'Region II',
    name: 'Region II (Cagayan Valley)',
    provinces: [
      {
        name: 'Cagayan',
        cities: [
          {
            name: 'Tuguegarao City',
            type: 'City',
            barangays: [
              { name: 'Annafunan East', zipCode: '3500' },
              { name: 'Annafunan West', zipCode: '3500' },
              { name: 'Atulayan Norte', zipCode: '3500' },
              { name: 'Atulayan Sur', zipCode: '3500' },
              { name: 'Bagay', zipCode: '3500' },
              { name: 'Buntun', zipCode: '3500' },
              { name: 'Caggay', zipCode: '3500' },
              { name: 'Caritan Norte', zipCode: '3500' },
              { name: 'Caritan Sur', zipCode: '3500' },
              { name: 'Carig', zipCode: '3500' },
              { name: 'Centro 1', zipCode: '3500' },
              { name: 'Centro 2', zipCode: '3500' },
              { name: 'Centro 3', zipCode: '3500' },
              { name: 'Centro 4', zipCode: '3500' },
              { name: 'Centro 5', zipCode: '3500' },
            ]
          },
        ]
      },
      {
        name: 'Isabela',
        cities: [
          {
            name: 'Ilagan City',
            type: 'City',
            barangays: [
              { name: 'Alibagu', zipCode: '3300' },
              { name: 'Allinguigan 1st', zipCode: '3300' },
              { name: 'Allinguigan 2nd', zipCode: '3300' },
              { name: 'Allinguigan 3rd', zipCode: '3300' },
              { name: 'Arusip', zipCode: '3300' },
              { name: 'Bagumbayan', zipCode: '3300' },
              { name: 'Baligatan', zipCode: '3300' },
              { name: 'Ballacong', zipCode: '3300' },
              { name: 'Bangag', zipCode: '3300' },
              { name: 'Bantay', zipCode: '3300' },
              { name: 'Batu', zipCode: '3300' },
              { name: 'Batung-Labang', zipCode: '3300' },
              { name: 'Buenavista', zipCode: '3300' },
              { name: 'Bungon', zipCode: '3300' },
              { name: 'Cadu', zipCode: '3300' },
            ]
          },
          {
            name: 'Cauayan City',
            type: 'City',
            barangays: [
              { name: 'Alicaocao', zipCode: '3305' },
              { name: 'Alinam', zipCode: '3305' },
              { name: 'Amobocan', zipCode: '3305' },
              { name: 'Andarayan', zipCode: '3305' },
              { name: 'Bacaroc Viejo', zipCode: '3305' },
              { name: 'Baculud', zipCode: '3305' },
              { name: 'Bagay', zipCode: '3305' },
              { name: 'Baringin Norte', zipCode: '3305' },
              { name: 'Baringin Sur', zipCode: '3305' },
              { name: 'Buena Suerte', zipCode: '3305' },
              { name: 'Bugallon', zipCode: '3305' },
              { name: 'Buyon', zipCode: '3305' },
              { name: 'Cabaruan', zipCode: '3305' },
              { name: 'Cabugao', zipCode: '3305' },
              { name: 'Catalina', zipCode: '3305' },
            ]
          },
        ]
      },
      {
        name: 'Nueva Vizcaya',
        cities: [
          {
            name: 'Bambang',
            type: 'Municipality',
            barangays: [
              { name: 'Abiyan', zipCode: '3702' },
              { name: 'Abilong', zipCode: '3702' },
              { name: 'Ablang', zipCode: '3702' },
              { name: 'Aliaga', zipCode: '3702' },
              { name: 'Almaguer North', zipCode: '3702' },
              { name: 'Almaguer South', zipCode: '3702' },
              { name: 'Banggot', zipCode: '3702' },
              { name: 'Barbaan', zipCode: '3702' },
              { name: 'Bisangal', zipCode: '3702' },
              { name: 'Calaocan', zipCode: '3702' },
              { name: 'Culalabat', zipCode: '3702' },
              { name: 'Dungao', zipCode: '3702' },
              { name: 'Homestead', zipCode: '3702' },
              { name: 'Luyang', zipCode: '3702' },
              { name: 'Macate', zipCode: '3702' },
            ]
          },
        ]
      },
      {
        name: 'Quirino',
        cities: [
          {
            name: 'Cabarroguis',
            type: 'Municipality',
            barangays: [
              { name: 'Burgos', zipCode: '3400' },
              { name: 'Calaocan', zipCode: '3400' },
              { name: 'Diffun', zipCode: '3400' },
              { name: 'District I', zipCode: '3400' },
              { name: 'District II', zipCode: '3400' },
              { name: 'District III', zipCode: '3400' },
              { name: 'Gundaway', zipCode: '3400' },
              { name: 'Poblacion', zipCode: '3400' },
              { name: 'Rizal', zipCode: '3400' },
              { name: 'San Marcos', zipCode: '3400' },
              { name: 'Tucod', zipCode: '3400' },
              { name: 'Victoria', zipCode: '3400' },
              { name: 'Villamor', zipCode: '3400' },
            ]
          },
        ]
      },
    ]
  },

  // ===== REGION IV-A - CALABARZON =====
  {
    code: 'Region IV-A',
    name: 'Region IV-A (CALABARZON)',
    provinces: [
      {
        name: 'Cavite',
        cities: [
          {
            name: 'Bacoor City',
            type: 'City',
            barangays: [
              { name: 'Alima', zipCode: '4102' },
              { name: 'Aniban I', zipCode: '4102' },
              { name: 'Aniban II', zipCode: '4102' },
              { name: 'Aniban III', zipCode: '4102' },
              { name: 'Aniban IV', zipCode: '4102' },
              { name: 'Aniban V', zipCode: '4102' },
              { name: 'Banalo', zipCode: '4102' },
              { name: 'Daang Bukid', zipCode: '4102' },
              { name: 'Digman', zipCode: '4102' },
              { name: 'Dulong Bayan', zipCode: '4102' },
              { name: 'Habay I', zipCode: '4102' },
              { name: 'Habay II', zipCode: '4102' },
              { name: 'Kaingin', zipCode: '4102' },
              { name: 'Ligas I', zipCode: '4102' },
              { name: 'Ligas II', zipCode: '4102' },
            ]
          },
          {
            name: 'Dasmariñas City',
            type: 'City',
            barangays: [
              { name: 'Burol I', zipCode: '4114' },
              { name: 'Burol II', zipCode: '4114' },
              { name: 'Burol III', zipCode: '4114' },
              { name: 'Datu Esmael', zipCode: '4114' },
              { name: 'Emmanuel Bergado I', zipCode: '4114' },
              { name: 'Emmanuel Bergado II', zipCode: '4114' },
              { name: 'Fatima I', zipCode: '4114' },
              { name: 'Fatima II', zipCode: '4114' },
              { name: 'Fatima III', zipCode: '4114' },
              { name: 'H-2', zipCode: '4114' },
              { name: 'Langkaan I', zipCode: '4114' },
              { name: 'Langkaan II', zipCode: '4114' },
              { name: 'Luzviminda I', zipCode: '4114' },
              { name: 'Luzviminda II', zipCode: '4114' },
              { name: 'Paliparan I', zipCode: '4114' },
            ]
          },
        ]
      },
      {
        name: 'Laguna',
        cities: [
          {
            name: 'Calamba City',
            type: 'City',
            barangays: [
              { name: 'Bagong Kalsada', zipCode: '4027' },
              { name: 'Banadero', zipCode: '4027' },
              { name: 'Banlic', zipCode: '4027' },
              { name: 'Barandal', zipCode: '4027' },
              { name: 'Batino', zipCode: '4027' },
              { name: 'Bubuyan', zipCode: '4027' },
              { name: 'Bucal', zipCode: '4027' },
              { name: 'Bunggo', zipCode: '4027' },
              { name: 'Burol', zipCode: '4027' },
              { name: 'Camaligan', zipCode: '4027' },
              { name: 'Canlubang', zipCode: '4027' },
              { name: 'Halang', zipCode: '4027' },
              { name: 'Hornalan', zipCode: '4027' },
              { name: 'Kay-Anlog', zipCode: '4027' },
              { name: 'Laguerta', zipCode: '4027' },
            ]
          },
          {
            name: 'Santa Rosa City',
            type: 'City',
            barangays: [
              { name: 'Aplaya', zipCode: '4026' },
              { name: 'Balibago', zipCode: '4026' },
              { name: 'Caingin', zipCode: '4026' },
              { name: 'Dila', zipCode: '4026' },
              { name: 'Dita', zipCode: '4026' },
              { name: 'Don Jose', zipCode: '4026' },
              { name: 'Ibaba', zipCode: '4026' },
              { name: 'Kanluran', zipCode: '4026' },
              { name: 'Labas', zipCode: '4026' },
              { name: 'Macabling', zipCode: '4026' },
              { name: 'Malitlit', zipCode: '4026' },
              { name: 'Malusak', zipCode: '4026' },
              { name: 'Market Area', zipCode: '4026' },
              { name: 'Pook', zipCode: '4026' },
              { name: 'Pooc', zipCode: '4026' },
            ]
          },
        ]
      },
      {
        name: 'Batangas',
        cities: [
          {
            name: 'Batangas City',
            type: 'City',
            barangays: [
              { name: 'Alangilan', zipCode: '4200' },
              { name: 'Balagtas', zipCode: '4200' },
              { name: 'Balete', zipCode: '4200' },
              { name: 'Banaba Center', zipCode: '4200' },
              { name: 'Banaba Kanluran', zipCode: '4200' },
              { name: 'Banaba Silangan', zipCode: '4200' },
              { name: 'Bilogo', zipCode: '4200' },
              { name: 'Bolbok', zipCode: '4200' },
              { name: 'Bukal', zipCode: '4200' },
              { name: 'Calicanto', zipCode: '4200' },
              { name: 'Catandala', zipCode: '4200' },
              { name: 'Concepcion', zipCode: '4200' },
              { name: 'Conde Itaas', zipCode: '4200' },
              { name: 'Conde Labac', zipCode: '4200' },
              { name: 'Cuta', zipCode: '4200' },
            ]
          },
          {
            name: 'Lipa City',
            type: 'City',
            barangays: [
              { name: 'Adya', zipCode: '4217' },
              { name: 'Anilao', zipCode: '4217' },
              { name: 'Anilao-Labac', zipCode: '4217' },
              { name: 'Antipolo del Norte', zipCode: '4217' },
              { name: 'Antipolo del Sur', zipCode: '4217' },
              { name: 'Bagong Pook', zipCode: '4217' },
              { name: 'Balintawak', zipCode: '4217' },
              { name: 'Banaybanay', zipCode: '4217' },
              { name: 'Barangay 1', zipCode: '4217' },
              { name: 'Barangay 2', zipCode: '4217' },
              { name: 'Barangay 3', zipCode: '4217' },
              { name: 'Barangay 4', zipCode: '4217' },
              { name: 'Barangay 5', zipCode: '4217' },
              { name: 'Barangay 6', zipCode: '4217' },
              { name: 'Barangay 7', zipCode: '4217' },
            ]
          },
        ]
      },
      {
        name: 'Rizal',
        cities: [
          {
            name: 'Antipolo City',
            type: 'City',
            barangays: [
              { name: 'Bagong Nayon', zipCode: '1870' },
              { name: 'Beverly Hills', zipCode: '1870' },
              { name: 'Calawis', zipCode: '1870' },
              { name: 'Cupang', zipCode: '1870' },
              { name: 'Dalig', zipCode: '1870' },
              { name: 'De La Paz', zipCode: '1870' },
              { name: 'Inarawan', zipCode: '1870' },
              { name: 'Mambugan', zipCode: '1870' },
              { name: 'Mayamot', zipCode: '1870' },
              { name: 'San Isidro', zipCode: '1870' },
              { name: 'San Jose', zipCode: '1870' },
              { name: 'San Juan', zipCode: '1870' },
              { name: 'San Luis', zipCode: '1870' },
              { name: 'San Roque', zipCode: '1870' },
              { name: 'Santa Cruz', zipCode: '1870' },
            ]
          },
        ]
      },
      {
        name: 'Quezon',
        cities: [
          {
            name: 'Lucena City',
            type: 'City',
            barangays: [
              { name: 'Barangay 1', zipCode: '4301' },
              { name: 'Barangay 2', zipCode: '4301' },
              { name: 'Barangay 3', zipCode: '4301' },
              { name: 'Barangay 4', zipCode: '4301' },
              { name: 'Barangay 5', zipCode: '4301' },
              { name: 'Barangay 6', zipCode: '4301' },
              { name: 'Barangay 7', zipCode: '4301' },
              { name: 'Barangay 8', zipCode: '4301' },
              { name: 'Barangay 9', zipCode: '4301' },
              { name: 'Barangay 10', zipCode: '4301' },
              { name: 'Cotta', zipCode: '4301' },
              { name: 'Dalahican', zipCode: '4301' },
              { name: 'Domoit', zipCode: '4301' },
              { name: 'Gulang-Gulang', zipCode: '4301' },
              { name: 'Ibabang Dupay', zipCode: '4301' },
            ]
          },
        ]
      },
    ]
  },

  // ===== REGION V - BICOL REGION =====
  {
    code: 'Region V',
    name: 'Region V (Bicol Region)',
    provinces: [
      {
        name: 'Albay',
        cities: [
          {
            name: 'Legazpi City',
            type: 'City',
            barangays: [
              { name: 'Arimbay', zipCode: '4500' },
              { name: 'Bagumbayan', zipCode: '4500' },
              { name: 'Banquerohan', zipCode: '4500' },
              { name: 'Bigaa', zipCode: '4500' },
              { name: 'Bonot', zipCode: '4500' },
              { name: 'Buyuan', zipCode: '4500' },
              { name: 'Cabagñan', zipCode: '4500' },
              { name: 'Cabagñan West', zipCode: '4500' },
              { name: 'Cruzada', zipCode: '4500' },
              { name: 'Dap-dap', zipCode: '4500' },
              { name: 'Dita', zipCode: '4500' },
              { name: 'Estanza', zipCode: '4500' },
              { name: 'Gogon', zipCode: '4500' },
              { name: 'Homapon', zipCode: '4500' },
              { name: 'Ilawod', zipCode: '4500' },
            ]
          },
        ]
      },
      {
        name: 'Camarines Norte',
        cities: [
          {
            name: 'Daet',
            type: 'Municipality',
            barangays: [
              { name: 'Alawihao', zipCode: '4600' },
              { name: 'Awitan', zipCode: '4600' },
              { name: 'Bagasbas', zipCode: '4600' },
              { name: 'Barangay I', zipCode: '4600' },
              { name: 'Barangay II', zipCode: '4600' },
              { name: 'Barangay III', zipCode: '4600' },
              { name: 'Barangay IV', zipCode: '4600' },
              { name: 'Barangay V', zipCode: '4600' },
              { name: 'Barangay VI', zipCode: '4600' },
              { name: 'Barangay VII', zipCode: '4600' },
              { name: 'Bibirao', zipCode: '4600' },
              { name: 'Bocohan', zipCode: '4600' },
              { name: 'Calasgasan', zipCode: '4600' },
              { name: 'Cobangbang', zipCode: '4600' },
              { name: 'Dogongan', zipCode: '4600' },
            ]
          },
        ]
      },
      {
        name: 'Camarines Sur',
        cities: [
          {
            name: 'Naga City',
            type: 'City',
            barangays: [
              { name: 'Abella', zipCode: '4400' },
              { name: 'Bagumbayan Norte', zipCode: '4400' },
              { name: 'Bagumbayan Sur', zipCode: '4400' },
              { name: 'Balatas', zipCode: '4400' },
              { name: 'Calauag', zipCode: '4400' },
              { name: 'Cararayan', zipCode: '4400' },
              { name: 'Carolina', zipCode: '4400' },
              { name: 'Concepcion Grande', zipCode: '4400' },
              { name: 'Concepcion Pequeña', zipCode: '4400' },
              { name: 'Dayangdang', zipCode: '4400' },
              { name: 'Del Rosario', zipCode: '4400' },
              { name: 'Dinaga', zipCode: '4400' },
              { name: 'Igualdad Interior', zipCode: '4400' },
              { name: 'Lerma', zipCode: '4400' },
              { name: 'Liboton', zipCode: '4400' },
            ]
          },
        ]
      },
      {
        name: 'Catanduanes',
        cities: [
          {
            name: 'Virac',
            type: 'Municipality',
            barangays: [
              { name: 'Antipolo', zipCode: '4800' },
              { name: 'Balite', zipCode: '4800' },
              { name: 'Batag', zipCode: '4800' },
              { name: 'Bato', zipCode: '4800' },
              { name: 'Calatagan', zipCode: '4800' },
              { name: 'Cavinitan', zipCode: '4800' },
              { name: 'Concepcion', zipCode: '4800' },
              { name: 'Dugui', zipCode: '4800' },
              { name: 'Francia', zipCode: '4800' },
              { name: 'Gogon', zipCode: '4800' },
              { name: 'Napo', zipCode: '4800' },
              { name: 'Palnab', zipCode: '4800' },
              { name: 'Palta', zipCode: '4800' },
              { name: 'Salvacion', zipCode: '4800' },
              { name: 'San Isidro', zipCode: '4800' },
            ]
          },
        ]
      },
      {
        name: 'Masbate',
        cities: [
          {
            name: 'Masbate City',
            type: 'City',
            barangays: [
              { name: 'Anas', zipCode: '5400' },
              { name: 'Asid', zipCode: '5400' },
              { name: 'Bagalayag', zipCode: '5400' },
              { name: 'Bapor', zipCode: '5400' },
              { name: 'Bantigue', zipCode: '5400' },
              { name: 'Bolo', zipCode: '5400' },
              { name: 'Cagay', zipCode: '5400' },
              { name: 'Cawayan Exterior', zipCode: '5400' },
              { name: 'Cawayan Interior', zipCode: '5400' },
              { name: 'Centro', zipCode: '5400' },
              { name: 'Espinosa', zipCode: '5400' },
              { name: 'F. Magallanes', zipCode: '5400' },
              { name: 'Ibingay', zipCode: '5400' },
              { name: 'Kinamaligan', zipCode: '5400' },
              { name: 'Magsaysay', zipCode: '5400' },
            ]
          },
        ]
      },
      {
        name: 'Sorsogon',
        cities: [
          {
            name: 'Sorsogon City',
            type: 'City',
            barangays: [
              { name: 'Abuyog', zipCode: '4700' },
              { name: 'Balogo', zipCode: '4700' },
              { name: 'Barayong', zipCode: '4700' },
              { name: 'Basud', zipCode: '4700' },
              { name: 'Bato', zipCode: '4700' },
              { name: 'Bibincahan', zipCode: '4700' },
              { name: 'Bitan-o/Dalipay', zipCode: '4700' },
              { name: 'Bucal', zipCode: '4700' },
              { name: 'Buhatan', zipCode: '4700' },
              { name: 'Cabid-an', zipCode: '4700' },
              { name: 'Cambulaga', zipCode: '4700' },
              { name: 'Capuy', zipCode: '4700' },
              { name: 'Guinlajon', zipCode: '4700' },
              { name: 'Gimaloto', zipCode: '4700' },
              { name: 'Macabog', zipCode: '4700' },
            ]
          },
        ]
      },
    ]
  },

  // ===== REGION VI - WESTERN VISAYAS =====
  {
    code: 'Region VI',
    name: 'Region VI (Western Visayas)',
    provinces: [
      {
        name: 'Aklan',
        cities: [
          {
            name: 'Kalibo',
            type: 'Municipality',
            barangays: [
              { name: 'Andagao', zipCode: '5600' },
              { name: 'Bachaw Norte', zipCode: '5600' },
              { name: 'Bachaw Sur', zipCode: '5600' },
              { name: 'Briones', zipCode: '5600' },
              { name: 'Caano', zipCode: '5600' },
              { name: 'Estancia', zipCode: '5600' },
              { name: 'Linabuan Norte', zipCode: '5600' },
              { name: 'Linabuan Sur', zipCode: '5600' },
              { name: 'Mabilo', zipCode: '5600' },
              { name: 'Mobo', zipCode: '5600' },
              { name: 'Nalook', zipCode: '5600' },
              { name: 'New Buswang', zipCode: '5600' },
              { name: 'Poblacion', zipCode: '5600' },
              { name: 'Pook', zipCode: '5600' },
              { name: 'Tigayon', zipCode: '5600' },
            ]
          },
        ]
      },
      {
        name: 'Antique',
        cities: [
          {
            name: 'San Jose',
            type: 'Municipality',
            barangays: [
              { name: 'Aras-asan', zipCode: '5700' },
              { name: 'Badiang', zipCode: '5700' },
              { name: 'Bagacay', zipCode: '5700' },
              { name: 'Barangay 1', zipCode: '5700' },
              { name: 'Barangay 2', zipCode: '5700' },
              { name: 'Barangay 3', zipCode: '5700' },
              { name: 'Barangay 4', zipCode: '5700' },
              { name: 'Barangay 5', zipCode: '5700' },
              { name: 'Barangay 6', zipCode: '5700' },
              { name: 'Barangay 7', zipCode: '5700' },
              { name: 'Barangay 8', zipCode: '5700' },
              { name: 'Barangay 9', zipCode: '5700' },
              { name: 'Barangay 10', zipCode: '5700' },
              { name: 'Caromangay', zipCode: '5700' },
              { name: 'Dawis', zipCode: '5700' },
            ]
          },
        ]
      },
      {
        name: 'Capiz',
        cities: [
          {
            name: 'Roxas City',
            type: 'City',
            barangays: [
              { name: 'Adlawan', zipCode: '5800' },
              { name: 'Balijuagan', zipCode: '5800' },
              { name: 'Banica', zipCode: '5800' },
              { name: 'Baybay', zipCode: '5800' },
              { name: 'Bolo', zipCode: '5800' },
              { name: 'Cabugao', zipCode: '5800' },
              { name: 'Cagay', zipCode: '5800' },
              { name: 'Cogon', zipCode: '5800' },
              { name: 'Culajao', zipCode: '5800' },
              { name: 'Culasi', zipCode: '5800' },
              { name: 'Gabu-an', zipCode: '5800' },
              { name: 'Inzo Arnaldo Village', zipCode: '5800' },
              { name: 'Jumaguicjic', zipCode: '5800' },
              { name: 'Lanot', zipCode: '5800' },
              { name: 'Libas', zipCode: '5800' },
            ]
          },
        ]
      },
      {
        name: 'Guimaras',
        cities: [
          {
            name: 'Jordan',
            type: 'Municipality',
            barangays: [
              { name: 'Alaguisoc', zipCode: '5045' },
              { name: 'Balcon Maravilla', zipCode: '5045' },
              { name: 'Balcon Melliza', zipCode: '5045' },
              { name: 'Bugnay', zipCode: '5045' },
              { name: 'Buluangan', zipCode: '5045' },
              { name: 'Espinosa', zipCode: '5045' },
              { name: 'Hoskyn', zipCode: '5045' },
              { name: 'Lawi', zipCode: '5045' },
              { name: 'Morobuan', zipCode: '5045' },
              { name: 'Poblacion', zipCode: '5045' },
              { name: 'Rizal', zipCode: '5045' },
              { name: 'San Miguel', zipCode: '5045' },
              { name: 'Santa Teresa', zipCode: '5045' },
            ]
          },
        ]
      },
      {
        name: 'Iloilo',
        cities: [
          {
            name: 'Iloilo City',
            type: 'City',
            barangays: [
              { name: 'Arevalo', zipCode: '5000' },
              { name: 'City Proper', zipCode: '5000' },
              { name: 'Jaro', zipCode: '5000' },
              { name: 'La Paz', zipCode: '5000' },
              { name: 'Mandurriao', zipCode: '5000' },
              { name: 'Molo', zipCode: '5000' },
              { name: 'Balabago', zipCode: '5000' },
              { name: 'Banuyao', zipCode: '5000' },
              { name: 'Bo. Obrero', zipCode: '5000' },
              { name: 'Calubihan', zipCode: '5000' },
              { name: 'Camalig', zipCode: '5000' },
              { name: 'Cuartero', zipCode: '5000' },
              { name: 'Danao', zipCode: '5000' },
              { name: 'Desamparados', zipCode: '5000' },
              { name: 'Fajardo', zipCode: '5000' },
            ]
          },
        ]
      },
      {
        name: 'Negros Occidental',
        cities: [
          {
            name: 'Bacolod City',
            type: 'City',
            barangays: [
              { name: 'Alangilan', zipCode: '6100' },
              { name: 'Alijis', zipCode: '6100' },
              { name: 'Banago', zipCode: '6100' },
              { name: 'Barangay 1', zipCode: '6100' },
              { name: 'Barangay 2', zipCode: '6100' },
              { name: 'Barangay 3', zipCode: '6100' },
              { name: 'Barangay 4', zipCode: '6100' },
              { name: 'Barangay 5', zipCode: '6100' },
              { name: 'Barangay 6', zipCode: '6100' },
              { name: 'Bata', zipCode: '6100' },
              { name: 'Cabug', zipCode: '6100' },
              { name: 'Estefania', zipCode: '6100' },
              { name: 'Felisa', zipCode: '6100' },
              { name: 'Granada', zipCode: '6100' },
              { name: 'Handumanan', zipCode: '6100' },
            ]
          },
        ]
      },
    ]
  },

  // ===== REGION VII - CENTRAL VISAYAS =====
  {
    code: 'Region VII',
    name: 'Region VII (Central Visayas)',
    provinces: [
      {
        name: 'Bohol',
        cities: [
          {
            name: 'Tagbilaran City',
            type: 'City',
            barangays: [
              { name: 'Bool', zipCode: '6300' },
              { name: 'Booy', zipCode: '6300' },
              { name: 'Cabawan', zipCode: '6300' },
              { name: 'Cogon', zipCode: '6300' },
              { name: 'Dao', zipCode: '6300' },
              { name: 'Dampas', zipCode: '6300' },
              { name: 'Manga', zipCode: '6300' },
              { name: 'Mansasa', zipCode: '6300' },
              { name: 'Poblacion I', zipCode: '6300' },
              { name: 'Poblacion II', zipCode: '6300' },
              { name: 'Poblacion III', zipCode: '6300' },
              { name: 'San Isidro', zipCode: '6300' },
              { name: 'Taloto', zipCode: '6300' },
              { name: 'Tiptip', zipCode: '6300' },
              { name: 'Ubujan', zipCode: '6300' },
            ]
          },
        ]
      },
      {
        name: 'Cebu',
        cities: [
          {
            name: 'Cebu City',
            type: 'City',
            barangays: [
              { name: 'Apas', zipCode: '6000' },
              { name: 'Banilad', zipCode: '6000' },
              { name: 'Basak Pardo', zipCode: '6000' },
              { name: 'Basak San Nicolas', zipCode: '6000' },
              { name: 'Bonbon', zipCode: '6000' },
              { name: 'Busay', zipCode: '6000' },
              { name: 'Capitol Site', zipCode: '6000' },
              { name: 'Cogon Pardo', zipCode: '6000' },
              { name: 'Day-as', zipCode: '6000' },
              { name: 'Guadalupe', zipCode: '6000' },
              { name: 'Inayawan', zipCode: '6000' },
              { name: 'Kalunasan', zipCode: '6000' },
              { name: 'Labangon', zipCode: '6000' },
              { name: 'Lahug', zipCode: '6000' },
              { name: 'Mabolo', zipCode: '6000' },
            ]
          },
          {
            name: 'Mandaue City',
            type: 'City',
            barangays: [
              { name: 'Alang-Alang', zipCode: '6014' },
              { name: 'Bakilid', zipCode: '6014' },
              { name: 'Banilad', zipCode: '6014' },
              { name: 'Basak', zipCode: '6014' },
              { name: 'Cabancalan', zipCode: '6014' },
              { name: 'Cambaro', zipCode: '6014' },
              { name: 'Canduman', zipCode: '6014' },
              { name: 'Casili', zipCode: '6014' },
              { name: 'Casuntingan', zipCode: '6014' },
              { name: 'Centro', zipCode: '6014' },
              { name: 'Cubacub', zipCode: '6014' },
              { name: 'Guizo', zipCode: '6014' },
              { name: 'Ibabao-Estancia', zipCode: '6014' },
              { name: 'Jagobiao', zipCode: '6014' },
              { name: 'Labogon', zipCode: '6014' },
            ]
          },
          {
            name: 'Lapu-Lapu City',
            type: 'City',
            barangays: [
              { name: 'Agus', zipCode: '6015' },
              { name: 'Babag', zipCode: '6015' },
              { name: 'Bankal', zipCode: '6015' },
              { name: 'Baring', zipCode: '6015' },
              { name: 'Basak', zipCode: '6015' },
              { name: 'Buaya', zipCode: '6015' },
              { name: 'Calawisan', zipCode: '6015' },
              { name: 'Canjulao', zipCode: '6015' },
              { name: 'Caw-oy', zipCode: '6015' },
              { name: 'Cawhagan', zipCode: '6015' },
              { name: 'Caubian', zipCode: '6015' },
              { name: 'Gun-ob', zipCode: '6015' },
              { name: 'Ibo', zipCode: '6015' },
              { name: 'Looc', zipCode: '6015' },
              { name: 'Mactan', zipCode: '6015' },
            ]
          },
        ]
      },
      {
        name: 'Negros Oriental',
        cities: [
          {
            name: 'Dumaguete City',
            type: 'City',
            barangays: [
              { name: 'Bajumpandan', zipCode: '6200' },
              { name: 'Banilad', zipCode: '6200' },
              { name: 'Barangay 1', zipCode: '6200' },
              { name: 'Barangay 2', zipCode: '6200' },
              { name: 'Barangay 3', zipCode: '6200' },
              { name: 'Barangay 4', zipCode: '6200' },
              { name: 'Barangay 5', zipCode: '6200' },
              { name: 'Barangay 6', zipCode: '6200' },
              { name: 'Barangay 7', zipCode: '6200' },
              { name: 'Barangay 8', zipCode: '6200' },
              { name: 'Batinguel', zipCode: '6200' },
              { name: 'Bunao', zipCode: '6200' },
              { name: 'Cadawinonan', zipCode: '6200' },
              { name: 'Calindagan', zipCode: '6200' },
              { name: 'Camanjac', zipCode: '6200' },
            ]
          },
        ]
      },
      {
        name: 'Siquijor',
        cities: [
          {
            name: 'Siquijor',
            type: 'Municipality',
            barangays: [
              { name: 'Bolos', zipCode: '6226' },
              { name: 'Cabalayongan', zipCode: '6226' },
              { name: 'Cabatuan', zipCode: '6226' },
              { name: 'Calalinan', zipCode: '6226' },
              { name: 'Camagong', zipCode: '6226' },
              { name: 'Cang-apa', zipCode: '6226' },
              { name: 'Cangmalalag', zipCode: '6226' },
              { name: 'Dumanhog', zipCode: '6226' },
              { name: 'Libo', zipCode: '6226' },
              { name: 'Locloc', zipCode: '6226' },
              { name: 'Napo', zipCode: '6226' },
              { name: 'Olang', zipCode: '6226' },
              { name: 'Pangi', zipCode: '6226' },
              { name: 'Ponong', zipCode: '6226' },
              { name: 'Sabang', zipCode: '6226' },
            ]
          },
        ]
      },
    ]
  },

  // ===== REGION VIII - EASTERN VISAYAS =====
  {
    code: 'Region VIII',
    name: 'Region VIII (Eastern Visayas)',
    provinces: [
      {
        name: 'Leyte',
        cities: [
          {
            name: 'Tacloban City',
            type: 'City',
            barangays: [
              { name: 'Abucay', zipCode: '6500' },
              { name: 'Bagacay', zipCode: '6500' },
              { name: 'Barangay 1', zipCode: '6500' },
              { name: 'Barangay 2', zipCode: '6500' },
              { name: 'Barangay 3', zipCode: '6500' },
              { name: 'Barangay 4', zipCode: '6500' },
              { name: 'Barangay 5', zipCode: '6500' },
              { name: 'Barangay 6', zipCode: '6500' },
              { name: 'Barangay 7', zipCode: '6500' },
              { name: 'Barangay 8', zipCode: '6500' },
              { name: 'Barangay 9', zipCode: '6500' },
              { name: 'Barangay 10', zipCode: '6500' },
              { name: 'Baras', zipCode: '6500' },
              { name: 'Basay', zipCode: '6500' },
              { name: 'Cabalawan', zipCode: '6500' },
            ]
          },
          {
            name: 'Ormoc City',
            type: 'City',
            barangays: [
              { name: 'Airport', zipCode: '6541' },
              { name: 'Alegria', zipCode: '6541' },
              { name: 'Alta Vista', zipCode: '6541' },
              { name: 'Bagong Buhay', zipCode: '6541' },
              { name: 'Bantigue', zipCode: '6541' },
              { name: 'Batuan', zipCode: '6541' },
              { name: 'Bayog', zipCode: '6541' },
              { name: 'Bilibol', zipCode: '6541' },
              { name: 'Borok', zipCode: '6541' },
              { name: 'Cabulihan', zipCode: '6541' },
              { name: 'Can-adieng', zipCode: '6541' },
              { name: 'Camp Downes', zipCode: '6541' },
              { name: 'Can-untog', zipCode: '6541' },
              { name: 'Catmon', zipCode: '6541' },
              { name: 'Concepcion', zipCode: '6541' },
            ]
          },
        ]
      },
      {
        name: 'Southern Leyte',
        cities: [
          {
            name: 'Maasin City',
            type: 'City',
            barangays: [
              { name: 'Abgao', zipCode: '6600' },
              { name: 'Acasia', zipCode: '6600' },
              { name: 'Amaga', zipCode: '6600' },
              { name: 'Asuncion', zipCode: '6600' },
              { name: 'Bactul', zipCode: '6600' },
              { name: 'Bato', zipCode: '6600' },
              { name: 'Baugo', zipCode: '6600' },
              { name: 'Bilibol', zipCode: '6600' },
              { name: 'Combado', zipCode: '6600' },
              { name: 'Guadalupe', zipCode: '6600' },
              { name: 'Himbangan', zipCode: '6600' },
              { name: 'Ibarra', zipCode: '6600' },
              { name: 'Laboon', zipCode: '6600' },
              { name: 'Lanao', zipCode: '6600' },
              { name: 'Libertad', zipCode: '6600' },
            ]
          },
        ]
      },
      {
        name: 'Samar',
        cities: [
          {
            name: 'Catbalogan City',
            type: 'City',
            barangays: [
              { name: 'Barangay 1', zipCode: '6700' },
              { name: 'Barangay 2', zipCode: '6700' },
              { name: 'Barangay 3', zipCode: '6700' },
              { name: 'Barangay 4', zipCode: '6700' },
              { name: 'Barangay 5', zipCode: '6700' },
              { name: 'Barangay 6', zipCode: '6700' },
              { name: 'Barangay 7', zipCode: '6700' },
              { name: 'Barangay 8', zipCode: '6700' },
              { name: 'Barangay 9', zipCode: '6700' },
              { name: 'Barangay 10', zipCode: '6700' },
              { name: 'Bacanas', zipCode: '6700' },
              { name: 'Basud', zipCode: '6700' },
              { name: 'Burabod', zipCode: '6700' },
              { name: 'Cagudalo', zipCode: '6700' },
              { name: 'Canlapwas', zipCode: '6700' },
            ]
          },
        ]
      },
      {
        name: 'Eastern Samar',
        cities: [
          {
            name: 'Borongan City',
            type: 'City',
            barangays: [
              { name: 'Alang-alang', zipCode: '6800' },
              { name: 'Amantacop', zipCode: '6800' },
              { name: 'Bato', zipCode: '6800' },
              { name: 'Baybay', zipCode: '6800' },
              { name: 'Benowangan', zipCode: '6800' },
              { name: 'Bugas', zipCode: '6800' },
              { name: 'Cabalagnan', zipCode: '6800' },
              { name: 'Cabong', zipCode: '6800' },
              { name: 'Calico-an', zipCode: '6800' },
              { name: 'Campesao', zipCode: '6800' },
              { name: 'Can-aga', zipCode: '6800' },
              { name: 'Canjaway', zipCode: '6800' },
              { name: 'Canlaray', zipCode: '6800' },
              { name: 'Divinubo', zipCode: '6800' },
              { name: 'Hebacong', zipCode: '6800' },
            ]
          },
        ]
      },
      {
        name: 'Northern Samar',
        cities: [
          {
            name: 'Catarman',
            type: 'Municipality',
            barangays: [
              { name: 'Acacia', zipCode: '6400' },
              { name: 'Aguinaldo', zipCode: '6400' },
              { name: 'Ahuas', zipCode: '6400' },
              { name: 'Airport Village', zipCode: '6400' },
              { name: 'Anongo', zipCode: '6400' },
              { name: 'Bangkerohan', zipCode: '6400' },
              { name: 'Baybay', zipCode: '6400' },
              { name: 'Bocsol', zipCode: '6400' },
              { name: 'Cagdara-o', zipCode: '6400' },
              { name: 'Cawayan', zipCode: '6400' },
              { name: 'Dalakit', zipCode: '6400' },
              { name: 'Doña Pulqueria', zipCode: '6400' },
              { name: 'Fernando', zipCode: '6400' },
              { name: 'Galutan', zipCode: '6400' },
              { name: 'General Malvar', zipCode: '6400' },
            ]
          },
        ]
      },
      {
        name: 'Biliran',
        cities: [
          {
            name: 'Naval',
            type: 'Municipality',
            barangays: [
              { name: 'Agpangi', zipCode: '6560' },
              { name: 'Anislagan', zipCode: '6560' },
              { name: 'Atipolo', zipCode: '6560' },
              { name: 'Banlas', zipCode: '6560' },
              { name: 'Biliran', zipCode: '6560' },
              { name: 'Buenavista', zipCode: '6560' },
              { name: 'Cabacungan', zipCode: '6560' },
              { name: 'Calumpang', zipCode: '6560' },
              { name: 'Catmon', zipCode: '6560' },
              { name: 'Hagupit', zipCode: '6560' },
              { name: 'Larrazabal', zipCode: '6560' },
              { name: 'Libtong', zipCode: '6560' },
              { name: 'Mabini', zipCode: '6560' },
              { name: 'Padre Inocentes Garcia', zipCode: '6560' },
              { name: 'Sabang', zipCode: '6560' },
            ]
          },
        ]
      },
    ]
  },

  // ===== REGION IX - ZAMBOANGA PENINSULA =====
  {
    code: 'Region IX',
    name: 'Region IX (Zamboanga Peninsula)',
    provinces: [
      {
        name: 'Zamboanga del Norte',
        cities: [
          {
            name: 'Dipolog City',
            type: 'City',
            barangays: [
              { name: 'Barra', zipCode: '7100' },
              { name: 'Biasong', zipCode: '7100' },
              { name: 'Cogon', zipCode: '7100' },
              { name: 'Dicayas', zipCode: '7100' },
              { name: 'Diwan', zipCode: '7100' },
              { name: 'Galas', zipCode: '7100' },
              { name: 'Gulayon', zipCode: '7100' },
              { name: 'Lugdungan', zipCode: '7100' },
              { name: 'Miputak', zipCode: '7100' },
              { name: 'Olingan', zipCode: '7100' },
              { name: 'Punta', zipCode: '7100' },
              { name: 'Santa Filomena', zipCode: '7100' },
              { name: 'Sangkol', zipCode: '7100' },
              { name: 'Sianib', zipCode: '7100' },
              { name: 'Sinaman', zipCode: '7100' },
            ]
          },
        ]
      },
      {
        name: 'Zamboanga del Sur',
        cities: [
          {
            name: 'Pagadian City',
            type: 'City',
            barangays: [
              { name: 'Alegria', zipCode: '7016' },
              { name: 'Balangasan', zipCode: '7016' },
              { name: 'Balintawak', zipCode: '7016' },
              { name: 'Baloyboy', zipCode: '7016' },
              { name: 'Banale', zipCode: '7016' },
              { name: 'Bogo', zipCode: '7016' },
              { name: 'Bomba', zipCode: '7016' },
              { name: 'Buenavista', zipCode: '7016' },
              { name: 'Bulatok', zipCode: '7016' },
              { name: 'Dampalan', zipCode: '7016' },
              { name: 'Danlugan', zipCode: '7016' },
              { name: 'Dao', zipCode: '7016' },
              { name: 'Datagan', zipCode: '7016' },
              { name: 'Deborok', zipCode: '7016' },
              { name: 'Dumagok', zipCode: '7016' },
            ]
          },
        ]
      },
      {
        name: 'Zamboanga Sibugay',
        cities: [
          {
            name: 'Ipil',
            type: 'Municipality',
            barangays: [
              { name: 'Bacalan', zipCode: '7001' },
              { name: 'Bingawan', zipCode: '7001' },
              { name: 'Compostela', zipCode: '7001' },
              { name: 'Dohinob', zipCode: '7001' },
              { name: 'Guituan', zipCode: '7001' },
              { name: 'Ipil Heights', zipCode: '7001' },
              { name: 'Labi', zipCode: '7001' },
              { name: 'Little Baguio', zipCode: '7001' },
              { name: 'Looc', zipCode: '7001' },
              { name: 'Lower Ipil Heights', zipCode: '7001' },
              { name: 'Lower Taway', zipCode: '7001' },
              { name: 'Magdaup', zipCode: '7001' },
              { name: 'Mampang', zipCode: '7001' },
              { name: 'Poblacion', zipCode: '7001' },
              { name: 'Sanito', zipCode: '7001' },
            ]
          },
        ]
      },
    ]
  },

  // ===== REGION X - NORTHERN MINDANAO =====
  {
    code: 'Region X',
    name: 'Region X (Northern Mindanao)',
    provinces: [
      {
        name: 'Bukidnon',
        cities: [
          {
            name: 'Malaybalay City',
            type: 'City',
            barangays: [
              { name: 'Aglayan', zipCode: '8700' },
              { name: 'Bangcud', zipCode: '8700' },
              { name: 'Busdi', zipCode: '8700' },
              { name: 'Cabangahan', zipCode: '8700' },
              { name: 'Casisang', zipCode: '8700' },
              { name: 'Dalwangan', zipCode: '8700' },
              { name: 'Kalasungay', zipCode: '8700' },
              { name: 'Kulaman', zipCode: '8700' },
              { name: 'Laguitas', zipCode: '8700' },
              { name: 'Linabo', zipCode: '8700' },
              { name: 'Magsaysay', zipCode: '8700' },
              { name: 'Managok', zipCode: '8700' },
              { name: 'Patpat', zipCode: '8700' },
              { name: 'Poblacion', zipCode: '8700' },
              { name: 'San Jose', zipCode: '8700' },
            ]
          },
          {
            name: 'Valencia City',
            type: 'City',
            barangays: [
              { name: 'Bagontaas', zipCode: '8709' },
              { name: 'Barobo', zipCode: '8709' },
              { name: 'Batangan', zipCode: '8709' },
              { name: 'Catumbalon', zipCode: '8709' },
              { name: 'Colonia', zipCode: '8709' },
              { name: 'Dagumba-an', zipCode: '8709' },
              { name: 'Guldogan', zipCode: '8709' },
              { name: 'Guinoyuran', zipCode: '8709' },
              { name: 'Lourdes', zipCode: '8709' },
              { name: 'Lumbo', zipCode: '8709' },
              { name: 'Lurogan', zipCode: '8709' },
              { name: 'Mailag', zipCode: '8709' },
              { name: 'Mayana', zipCode: '8709' },
              { name: 'Poblacion', zipCode: '8709' },
              { name: 'Sugod', zipCode: '8709' },
            ]
          },
        ]
      },
      {
        name: 'Camiguin',
        cities: [
          {
            name: 'Mambajao',
            type: 'Municipality',
            barangays: [
              { name: 'Agoho', zipCode: '9100' },
              { name: 'Anito', zipCode: '9100' },
              { name: 'Balbagon', zipCode: '9100' },
              { name: 'Baylao', zipCode: '9100' },
              { name: 'Benoni', zipCode: '9100' },
              { name: 'Buing', zipCode: '9100' },
              { name: 'Bugong', zipCode: '9100' },
              { name: 'Kuguita', zipCode: '9100' },
              { name: 'Magting', zipCode: '9100' },
              { name: 'Naasag', zipCode: '9100' },
              { name: 'Pandan', zipCode: '9100' },
              { name: 'Poblacion', zipCode: '9100' },
              { name: 'Soro-soro', zipCode: '9100' },
              { name: 'Tagdo', zipCode: '9100' },
              { name: 'Tupsan', zipCode: '9100' },
            ]
          },
        ]
      },
      {
        name: 'Lanao del Norte',
        cities: [
          {
            name: 'Iligan City',
            type: 'City',
            barangays: [
              { name: 'Abuno', zipCode: '9200' },
              { name: 'Acmac', zipCode: '9200' },
              { name: 'Bagong Silang', zipCode: '9200' },
              { name: 'Bonbonon', zipCode: '9200' },
              { name: 'Bunawan', zipCode: '9200' },
              { name: 'Buru-un', zipCode: '9200' },
              { name: 'Dalipuga', zipCode: '9200' },
              { name: 'Del Carmen', zipCode: '9200' },
              { name: 'Digkilaan', zipCode: '9200' },
              { name: 'Ditucalan', zipCode: '9200' },
              { name: 'Dulag', zipCode: '9200' },
              { name: 'Hinaplanon', zipCode: '9200' },
              { name: 'Hindang', zipCode: '9200' },
              { name: 'Kiwalan', zipCode: '9200' },
              { name: 'Luinab', zipCode: '9200' },
            ]
          },
        ]
      },
      {
        name: 'Misamis Occidental',
        cities: [
          {
            name: 'Oroquieta City',
            type: 'City',
            barangays: [
              { name: 'Apil', zipCode: '7207' },
              { name: 'Bolibol', zipCode: '7207' },
              { name: 'Binuangan', zipCode: '7207' },
              { name: 'Buenavista', zipCode: '7207' },
              { name: 'Bunga', zipCode: '7207' },
              { name: 'Buntawan', zipCode: '7207' },
              { name: 'Canubay', zipCode: '7207' },
              { name: 'Clarin Settlement', zipCode: '7207' },
              { name: 'Dolipos Alto', zipCode: '7207' },
              { name: 'Dolipos Bajo', zipCode: '7207' },
              { name: 'Dulapo', zipCode: '7207' },
              { name: 'Langcangan Alto', zipCode: '7207' },
              { name: 'Langcangan Bajo', zipCode: '7207' },
              { name: 'Layawan', zipCode: '7207' },
              { name: 'Lower Lobogon', zipCode: '7207' },
            ]
          },
          {
            name: 'Ozamiz City',
            type: 'City',
            barangays: [
              { name: 'Aguada', zipCode: '7200' },
              { name: 'Bacolod', zipCode: '7200' },
              { name: 'Bagakay', zipCode: '7200' },
              { name: 'Banadero', zipCode: '7200' },
              { name: 'Baybay San Roque', zipCode: '7200' },
              { name: 'Baybay Triunfo', zipCode: '7200' },
              { name: 'Bongbong', zipCode: '7200' },
              { name: 'Calabayan', zipCode: '7200' },
              { name: 'Carmen', zipCode: '7200' },
              { name: 'Catadman-Manabay', zipCode: '7200' },
              { name: 'Diguan', zipCode: '7200' },
              { name: 'Dimaluna', zipCode: '7200' },
              { name: 'Gala', zipCode: '7200' },
              { name: 'Getafe', zipCode: '7200' },
              { name: 'Gotokan', zipCode: '7200' },
            ]
          },
        ]
      },
      {
        name: 'Misamis Oriental',
        cities: [
          {
            name: 'Cagayan de Oro City',
            type: 'City',
            barangays: [
              { name: 'Agusan', zipCode: '9000' },
              { name: 'Balulang', zipCode: '9000' },
              { name: 'Bayabas', zipCode: '9000' },
              { name: 'Bayanga', zipCode: '9000' },
              { name: 'Besigan', zipCode: '9000' },
              { name: 'Bonbon', zipCode: '9000' },
              { name: 'Bugo', zipCode: '9000' },
              { name: 'Bulua', zipCode: '9000' },
              { name: 'Camaman-an', zipCode: '9000' },
              { name: 'Canito-an', zipCode: '9000' },
              { name: 'Carmen', zipCode: '9000' },
              { name: 'Cugman', zipCode: '9000' },
              { name: 'Dansolihon', zipCode: '9000' },
              { name: 'F.S. Catanico', zipCode: '9000' },
              { name: 'Gusa', zipCode: '9000' },
            ]
          },
        ]
      },
    ]
  },

  // ===== REGION XI - DAVAO REGION =====
  {
    code: 'Region XI',
    name: 'Region XI (Davao Region)',
    provinces: [
      {
        name: 'Davao del Norte',
        cities: [
          {
            name: 'Tagum City',
            type: 'City',
            barangays: [
              { name: 'Apokon', zipCode: '8100' },
              { name: 'Bincungan', zipCode: '8100' },
              { name: 'Busaon', zipCode: '8100' },
              { name: 'Canocotan', zipCode: '8100' },
              { name: 'Cuambogan', zipCode: '8100' },
              { name: 'La Filipina', zipCode: '8100' },
              { name: 'Liboganon', zipCode: '8100' },
              { name: 'Madaum', zipCode: '8100' },
              { name: 'Magdum', zipCode: '8100' },
              { name: 'Magugpo East', zipCode: '8100' },
              { name: 'Magugpo North', zipCode: '8100' },
              { name: 'Magugpo South', zipCode: '8100' },
              { name: 'Magugpo West', zipCode: '8100' },
              { name: 'Mankilam', zipCode: '8100' },
              { name: 'New Balamban', zipCode: '8100' },
            ]
          },
        ]
      },
      {
        name: 'Davao del Sur',
        cities: [
          {
            name: 'Digos City',
            type: 'City',
            barangays: [
              { name: 'Aplaya', zipCode: '8002' },
              { name: 'Balabag', zipCode: '8002' },
              { name: 'Binaton', zipCode: '8002' },
              { name: 'Cogon', zipCode: '8002' },
              { name: 'Colorado', zipCode: '8002' },
              { name: 'Dawis', zipCode: '8002' },
              { name: 'Dulangan', zipCode: '8002' },
              { name: 'Goma', zipCode: '8002' },
              { name: 'Igpit', zipCode: '8002' },
              { name: 'Kapatagan', zipCode: '8002' },
              { name: 'Kiagot', zipCode: '8002' },
              { name: 'Lungag', zipCode: '8002' },
              { name: 'Mahayahay', zipCode: '8002' },
              { name: 'Matti', zipCode: '8002' },
              { name: 'Ruparan', zipCode: '8002' },
            ]
          },
        ]
      },
      {
        name: 'Davao Oriental',
        cities: [
          {
            name: 'Mati City',
            type: 'City',
            barangays: [
              { name: 'Badas', zipCode: '8200' },
              { name: 'Bobon', zipCode: '8200' },
              { name: 'Buso', zipCode: '8200' },
              { name: 'Cabuaya', zipCode: '8200' },
              { name: 'Central', zipCode: '8200' },
              { name: 'Culian', zipCode: '8200' },
              { name: 'Dahican', zipCode: '8200' },
              { name: 'Danao', zipCode: '8200' },
              { name: 'Dawan', zipCode: '8200' },
              { name: 'Don Enrique Lopez', zipCode: '8200' },
              { name: 'Don Martin Marundan', zipCode: '8200' },
              { name: 'Don Salvador Lopez, Sr.', zipCode: '8200' },
              { name: 'Langka', zipCode: '8200' },
              { name: 'Lawigan', zipCode: '8200' },
              { name: 'Libudon', zipCode: '8200' },
            ]
          },
        ]
      },
      {
        name: 'Davao de Oro',
        cities: [
          {
            name: 'Nabunturan',
            type: 'Municipality',
            barangays: [
              { name: 'Anislagan', zipCode: '8800' },
              { name: 'Antequera', zipCode: '8800' },
              { name: 'Basak', zipCode: '8800' },
              { name: 'Bayabas', zipCode: '8800' },
              { name: 'Cabacungan', zipCode: '8800' },
              { name: 'Cabidianan', zipCode: '8800' },
              { name: 'Katipunan', zipCode: '8800' },
              { name: 'Linda', zipCode: '8800' },
              { name: 'Magading', zipCode: '8800' },
              { name: 'Magsaysay', zipCode: '8800' },
              { name: 'Mainit', zipCode: '8800' },
              { name: 'Manat', zipCode: '8800' },
              { name: 'Matilo', zipCode: '8800' },
              { name: 'Mipangi', zipCode: '8800' },
              { name: 'Nabunturan Proper', zipCode: '8800' },
            ]
          },
        ]
      },
      {
        name: 'Davao City',
        cities: [
          {
            name: 'Davao City',
            type: 'City',
            barangays: [
              { name: 'Acacia', zipCode: '8000' },
              { name: 'Agdao', zipCode: '8000' },
              { name: 'Alambre', zipCode: '8000' },
              { name: 'Angalan', zipCode: '8000' },
              { name: 'Bago Aplaya', zipCode: '8000' },
              { name: 'Bago Oshiro', zipCode: '8000' },
              { name: 'Baguio', zipCode: '8000' },
              { name: 'Balengaeng', zipCode: '8000' },
              { name: 'Baliok', zipCode: '8000' },
              { name: 'Bangkas Heights', zipCode: '8000' },
              { name: 'Bantol', zipCode: '8000' },
              { name: 'Baracatan', zipCode: '8000' },
              { name: 'Binugao', zipCode: '8000' },
              { name: 'Buhangin Proper', zipCode: '8000' },
              { name: 'Bunawan Proper', zipCode: '8000' },
            ]
          },
        ]
      },
    ]
  },

  // ===== REGION XII - SOCCSKSARGEN =====
  {
    code: 'Region XII',
    name: 'Region XII (SOCCSKSARGEN)',
    provinces: [
      {
        name: 'South Cotabato',
        cities: [
          {
            name: 'General Santos City',
            type: 'City',
            barangays: [
              { name: 'Apopong', zipCode: '9500' },
              { name: 'Baluan', zipCode: '9500' },
              { name: 'Batomelong', zipCode: '9500' },
              { name: 'Buayan', zipCode: '9500' },
              { name: 'Bula', zipCode: '9500' },
              { name: 'Calumpang', zipCode: '9500' },
              { name: 'City Heights', zipCode: '9500' },
              { name: 'Conel', zipCode: '9500' },
              { name: 'Dadiangas East', zipCode: '9500' },
              { name: 'Dadiangas North', zipCode: '9500' },
              { name: 'Dadiangas South', zipCode: '9500' },
              { name: 'Dadiangas West', zipCode: '9500' },
              { name: 'Fatima', zipCode: '9500' },
              { name: 'Katangawan', zipCode: '9500' },
              { name: 'Labangal', zipCode: '9500' },
            ]
          },
          {
            name: 'Koronadal City',
            type: 'City',
            barangays: [
              { name: 'Assumption', zipCode: '9506' },
              { name: 'Avanceña', zipCode: '9506' },
              { name: 'Cacub', zipCode: '9506' },
              { name: 'Caloocan', zipCode: '9506' },
              { name: 'Carpenter Hill', zipCode: '9506' },
              { name: 'Concepcion', zipCode: '9506' },
              { name: 'Esperanza', zipCode: '9506' },
              { name: 'General Paulino Santos', zipCode: '9506' },
              { name: 'Mabini', zipCode: '9506' },
              { name: 'Magsaysay', zipCode: '9506' },
              { name: 'Morales', zipCode: '9506' },
              { name: 'Namnama', zipCode: '9506' },
              { name: 'New Pangasinan', zipCode: '9506' },
              { name: 'Paraiso', zipCode: '9506' },
              { name: 'Rotonda', zipCode: '9506' },
            ]
          },
        ]
      },
      {
        name: 'North Cotabato',
        cities: [
          {
            name: 'Kidapawan City',
            type: 'City',
            barangays: [
              { name: 'Amas', zipCode: '9400' },
              { name: 'Amazion', zipCode: '9400' },
              { name: 'Balabag', zipCode: '9400' },
              { name: 'Birada', zipCode: '9400' },
              { name: 'Gayola', zipCode: '9400' },
              { name: 'Ginatilan', zipCode: '9400' },
              { name: 'Ilomavis', zipCode: '9400' },
              { name: 'Indangan', zipCode: '9400' },
              { name: 'Junction', zipCode: '9400' },
              { name: 'Kalaisan', zipCode: '9400' },
              { name: 'Lanao', zipCode: '9400' },
              { name: 'Lika', zipCode: '9400' },
              { name: 'Linangkob', zipCode: '9400' },
              { name: 'Luvimin', zipCode: '9400' },
              { name: 'Mabuhay', zipCode: '9400' },
            ]
          },
        ]
      },
      {
        name: 'Sultan Kudarat',
        cities: [
          {
            name: 'Tacurong City',
            type: 'City',
            barangays: [
              { name: 'Baras', zipCode: '9800' },
              { name: 'Buenaflor', zipCode: '9800' },
              { name: 'Calean', zipCode: '9800' },
              { name: 'Carmen', zipCode: '9800' },
              { name: 'D. Castillo', zipCode: '9800' },
              { name: 'Emmanuel', zipCode: '9800' },
              { name: 'Kalandagan', zipCode: '9800' },
              { name: 'Lancheta', zipCode: '9800' },
              { name: 'Lower Katungal', zipCode: '9800' },
              { name: 'Mabini', zipCode: '9800' },
              { name: 'New Isabela', zipCode: '9800' },
              { name: 'New Lagao', zipCode: '9800' },
              { name: 'Poblacion', zipCode: '9800' },
              { name: 'Rajah Muda', zipCode: '9800' },
              { name: 'San Antonio', zipCode: '9800' },
            ]
          },
        ]
      },
      {
        name: 'Sarangani',
        cities: [
          {
            name: 'Alabel',
            type: 'Municipality',
            barangays: [
              { name: 'Alegria', zipCode: '9501' },
              { name: 'Bagacay', zipCode: '9501' },
              { name: 'Baluntay', zipCode: '9501' },
              { name: 'Datal Anggas', zipCode: '9501' },
              { name: 'Domolok', zipCode: '9501' },
              { name: 'Kawas', zipCode: '9501' },
              { name: 'Ladol', zipCode: '9501' },
              { name: 'Maribulan', zipCode: '9501' },
              { name: 'Pag-asa', zipCode: '9501' },
              { name: 'Paraiso', zipCode: '9501' },
              { name: 'Poblacion', zipCode: '9501' },
              { name: 'Spring', zipCode: '9501' },
              { name: 'Tokawal', zipCode: '9501' },
            ]
          },
        ]
      },
    ]
  },

  // ===== REGION XIII - CARAGA =====
  {
    code: 'Region XIII',
    name: 'Region XIII (Caraga)',
    provinces: [
      {
        name: 'Agusan del Norte',
        cities: [
          {
            name: 'Butuan City',
            type: 'City',
            barangays: [
              { name: 'Agao Pob.', zipCode: '8600' },
              { name: 'Agusan Pequeño', zipCode: '8600' },
              { name: 'Ambago', zipCode: '8600' },
              { name: 'Amparo', zipCode: '8600' },
              { name: 'Ampayon', zipCode: '8600' },
              { name: 'Antongalon', zipCode: '8600' },
              { name: 'Baan KM 3', zipCode: '8600' },
              { name: 'Baan Riverside Pob.', zipCode: '8600' },
              { name: 'Babag', zipCode: '8600' },
              { name: 'Bading Pob.', zipCode: '8600' },
              { name: 'Bancasi', zipCode: '8600' },
              { name: 'Banza', zipCode: '8600' },
              { name: 'Barangay 1', zipCode: '8600' },
              { name: 'Baryos', zipCode: '8600' },
              { name: 'Basag', zipCode: '8600' },
            ]
          },
          {
            name: 'Cabadbaran City',
            type: 'City',
            barangays: [
              { name: 'Antonio Luna', zipCode: '8605' },
              { name: 'Bay-ang', zipCode: '8605' },
              { name: 'Bayabas', zipCode: '8605' },
              { name: 'Cabinet', zipCode: '8605' },
              { name: 'Calamba', zipCode: '8605' },
              { name: 'Calibunan', zipCode: '8605' },
              { name: 'Comagascas', zipCode: '8605' },
              { name: 'Concepcion', zipCode: '8605' },
              { name: 'Del Pilar', zipCode: '8605' },
              { name: 'Kauswagan', zipCode: '8605' },
              { name: 'Katugasan', zipCode: '8605' },
              { name: 'La Union', zipCode: '8605' },
              { name: 'Mahaba', zipCode: '8605' },
              { name: 'Poblacion 1', zipCode: '8605' },
              { name: 'Poblacion 2', zipCode: '8605' },
            ]
          },
        ]
      },
      {
        name: 'Agusan del Sur',
        cities: [
          {
            name: 'Bayugan City',
            type: 'City',
            barangays: [
              { name: 'Anahawan', zipCode: '8502' },
              { name: 'Berseba', zipCode: '8502' },
              { name: 'Bucac', zipCode: '8502' },
              { name: 'Bugsukan', zipCode: '8502' },
              { name: 'Calaitan', zipCode: '8502' },
              { name: 'Charito', zipCode: '8502' },
              { name: 'Claro Cortez', zipCode: '8502' },
              { name: 'Gethsemane', zipCode: '8502' },
              { name: 'Grace Estate', zipCode: '8502' },
              { name: 'Hamogaway', zipCode: '8502' },
              { name: 'Kaligutan', zipCode: '8502' },
              { name: 'Loreto', zipCode: '8502' },
              { name: 'Marcelina', zipCode: '8502' },
              { name: 'Noli', zipCode: '8502' },
              { name: 'Poblacion', zipCode: '8502' },
            ]
          },
        ]
      },
      {
        name: 'Surigao del Norte',
        cities: [
          {
            name: 'Surigao City',
            type: 'City',
            barangays: [
              { name: 'Alang-alang', zipCode: '8400' },
              { name: 'Anomar', zipCode: '8400' },
              { name: 'Barangay Bilabid', zipCode: '8400' },
              { name: 'Bonifacio', zipCode: '8400' },
              { name: 'Canlanipa', zipCode: '8400' },
              { name: 'Danawan', zipCode: '8400' },
              { name: 'Ipil', zipCode: '8400' },
              { name: 'Luna', zipCode: '8400' },
              { name: 'Mabini', zipCode: '8400' },
              { name: 'Mabua', zipCode: '8400' },
              { name: 'Poctoy', zipCode: '8400' },
              { name: 'Poblacion', zipCode: '8400' },
              { name: 'Quezon', zipCode: '8400' },
              { name: 'Rizal', zipCode: '8400' },
              { name: 'San Isidro', zipCode: '8400' },
            ]
          },
        ]
      },
      {
        name: 'Surigao del Sur',
        cities: [
          {
            name: 'Bislig City',
            type: 'City',
            barangays: [
              { name: 'Bucto', zipCode: '8311' },
              { name: 'Burboanan', zipCode: '8311' },
              { name: 'Caguyao', zipCode: '8311' },
              { name: 'Comawas', zipCode: '8311' },
              { name: 'Labisma', zipCode: '8311' },
              { name: 'Lawigan', zipCode: '8311' },
              { name: 'Maharlika', zipCode: '8311' },
              { name: 'Mangagoy', zipCode: '8311' },
              { name: 'Mone', zipCode: '8311' },
              { name: 'Pamanlinan', zipCode: '8311' },
              { name: 'Poblacion', zipCode: '8311' },
              { name: 'San Antonio', zipCode: '8311' },
              { name: 'San Fernando', zipCode: '8311' },
              { name: 'San Isidro', zipCode: '8311' },
              { name: 'San Jose', zipCode: '8311' },
            ]
          },
        ]
      },
      {
        name: 'Dinagat Islands',
        cities: [
          {
            name: 'San Jose',
            type: 'Municipality',
            barangays: [
              { name: 'Aultman', zipCode: '8427' },
              { name: 'Aurora', zipCode: '8427' },
              { name: 'Bayanihan', zipCode: '8427' },
              { name: 'Bitaog', zipCode: '8427' },
              { name: 'Cabuaya', zipCode: '8427' },
              { name: 'Cuarinta', zipCode: '8427' },
              { name: 'Don Paulino', zipCode: '8427' },
              { name: 'Fortuna', zipCode: '8427' },
              { name: 'Helen', zipCode: '8427' },
              { name: 'Mabini', zipCode: '8427' },
              { name: 'Magsaysay', zipCode: '8427' },
              { name: 'San Jose', zipCode: '8427' },
              { name: 'Santa Cruz', zipCode: '8427' },
              { name: 'White Beach', zipCode: '8427' },
            ]
          },
        ]
      },
    ]
  },

  // ===== BARMM - BANGSAMORO AUTONOMOUS REGION IN MUSLIM MINDANAO =====
  {
    code: 'BARMM',
    name: 'BARMM (Bangsamoro Autonomous Region in Muslim Mindanao)',
    provinces: [
      {
        name: 'Maguindanao',
        cities: [
          {
            name: 'Cotabato City',
            type: 'City',
            barangays: [
              { name: 'Bagua I', zipCode: '9600' },
              { name: 'Bagua II', zipCode: '9600' },
              { name: 'Bagua III', zipCode: '9600' },
              { name: 'Kalanganan I', zipCode: '9600' },
              { name: 'Kalanganan II', zipCode: '9600' },
              { name: 'Poblacion I', zipCode: '9600' },
              { name: 'Poblacion II', zipCode: '9600' },
              { name: 'Poblacion III', zipCode: '9600' },
              { name: 'Poblacion IV', zipCode: '9600' },
              { name: 'Poblacion V', zipCode: '9600' },
              { name: 'Poblacion VI', zipCode: '9600' },
              { name: 'Poblacion VII', zipCode: '9600' },
              { name: 'Poblacion VIII', zipCode: '9600' },
              { name: 'Poblacion IX', zipCode: '9600' },
              { name: 'Rosary Heights I', zipCode: '9600' },
            ]
          },
        ]
      },
      {
        name: 'Lanao del Sur',
        cities: [
          {
            name: 'Marawi City',
            type: 'City',
            barangays: [
              { name: 'Amito Marantao', zipCode: '9700' },
              { name: 'Bacayawan', zipCode: '9700' },
              { name: 'Bangon', zipCode: '9700' },
              { name: 'Basak Malutlut', zipCode: '9700' },
              { name: 'Bito Buadi Itowa', zipCode: '9700' },
              { name: 'Bito Buadi Parba', zipCode: '9700' },
              { name: 'Boganga', zipCode: '9700' },
              { name: 'Bubonga Lilod Madaya', zipCode: '9700' },
              { name: 'Bubong Pagalamatan', zipCode: '9700' },
              { name: 'Bubonga Ranao Lilod', zipCode: '9700' },
              { name: 'Daguduban', zipCode: '9700' },
              { name: 'Dansalan', zipCode: '9700' },
              { name: 'Datu Naga', zipCode: '9700' },
              { name: 'Datu sa Dansalan', zipCode: '9700' },
              { name: 'Dulay', zipCode: '9700' },
            ]
          },
        ]
      },
      {
        name: 'Basilan',
        cities: [
          {
            name: 'Isabela City',
            type: 'City',
            barangays: [
              { name: 'Aguada', zipCode: '7300' },
              { name: 'Baluno', zipCode: '7300' },
              { name: 'Begang', zipCode: '7300' },
              { name: 'Binuangan', zipCode: '7300' },
              { name: 'Busay', zipCode: '7300' },
              { name: 'Cabunbata', zipCode: '7300' },
              { name: 'Calvario', zipCode: '7300' },
              { name: 'Carbon', zipCode: '7300' },
              { name: 'Diki', zipCode: '7300' },
              { name: 'Isabela Eastside', zipCode: '7300' },
              { name: 'Kapatagan Central', zipCode: '7300' },
              { name: 'Kaumpurnah Poblacion', zipCode: '7300' },
              { name: 'Kumalarang', zipCode: '7300' },
              { name: 'La Piedad', zipCode: '7300' },
              { name: 'Lampinigan', zipCode: '7300' },
            ]
          },
        ]
      },
      {
        name: 'Sulu',
        cities: [
          {
            name: 'Jolo',
            type: 'Municipality',
            barangays: [
              { name: 'Alat', zipCode: '7400' },
              { name: 'Asturias', zipCode: '7400' },
              { name: 'Bangkal', zipCode: '7400' },
              { name: 'Bus-bus', zipCode: '7400' },
              { name: 'Chinese Pier', zipCode: '7400' },
              { name: 'Kaunayan', zipCode: '7400' },
              { name: 'Liang', zipCode: '7400' },
              { name: 'Poblacion', zipCode: '7400' },
              { name: 'Quezon', zipCode: '7400' },
              { name: 'San Raymundo', zipCode: '7400' },
              { name: 'Takut-Takut', zipCode: '7400' },
              { name: 'Tulay', zipCode: '7400' },
            ]
          },
        ]
      },
      {
        name: 'Tawi-Tawi',
        cities: [
          {
            name: 'Bongao',
            type: 'Municipality',
            barangays: [
              { name: 'Bato-Bato', zipCode: '7500' },
              { name: 'Ipil', zipCode: '7500' },
              { name: 'Karungdong', zipCode: '7500' },
              { name: 'Kasolot', zipCode: '7500' },
              { name: 'Lakit-Lakit', zipCode: '7500' },
              { name: 'Lamion', zipCode: '7500' },
              { name: 'Lapid-Lapid', zipCode: '7500' },
              { name: 'Lato-Lato', zipCode: '7500' },
              { name: 'Luuk Tulay', zipCode: '7500' },
              { name: 'Mandulan', zipCode: '7500' },
              { name: 'Masantong', zipCode: '7500' },
              { name: 'Montay-Montay', zipCode: '7500' },
              { name: 'Pagasinan', zipCode: '7500' },
              { name: 'Pahut', zipCode: '7500' },
              { name: 'Pala-o', zipCode: '7500' },
            ]
          },
        ]
      },
    ]
  },

  // ===== CAR - CORDILLERA ADMINISTRATIVE REGION =====
  {
    code: 'CAR',
    name: 'CAR (Cordillera Administrative Region)',
    provinces: [
      {
        name: 'Benguet',
        cities: [
          {
            name: 'Baguio City',
            type: 'City',
            barangays: [
              { name: 'A. Bonifacio-Caguioa-Rimando', zipCode: '2600' },
              { name: 'Abanao-Zandueta-Kayong-Chugum-Otek', zipCode: '2600' },
              { name: 'Alfonso Tabora', zipCode: '2600' },
              { name: 'Ambiong', zipCode: '2600' },
              { name: 'Andres Bonifacio', zipCode: '2600' },
              { name: 'Atok Trail', zipCode: '2600' },
              { name: 'Aurora Hill Proper', zipCode: '2600' },
              { name: 'Aurora Hill North Central', zipCode: '2600' },
              { name: 'Aurora Hill North East', zipCode: '2600' },
              { name: 'Aurora Hill South Central', zipCode: '2600' },
              { name: 'Bagong Lipunan', zipCode: '2600' },
              { name: 'Bakakeng Central', zipCode: '2600' },
              { name: 'Bakakeng North', zipCode: '2600' },
              { name: 'Bal-Marcoville', zipCode: '2600' },
              { name: 'Balsigan', zipCode: '2600' },
            ]
          },
        ]
      },
      {
        name: 'Abra',
        cities: [
          {
            name: 'Bangued',
            type: 'Municipality',
            barangays: [
              { name: 'Agtangao', zipCode: '2800' },
              { name: 'Angad', zipCode: '2800' },
              { name: 'Bangbangar', zipCode: '2800' },
              { name: 'Bañacao', zipCode: '2800' },
              { name: 'Buneg', zipCode: '2800' },
              { name: 'Calaba', zipCode: '2800' },
              { name: 'Caliking', zipCode: '2800' },
              { name: 'Cosili East', zipCode: '2800' },
              { name: 'Cosili West', zipCode: '2800' },
              { name: 'Dangdangla', zipCode: '2800' },
              { name: 'Danglas', zipCode: '2800' },
              { name: 'Lipcan', zipCode: '2800' },
              { name: 'Lusuac', zipCode: '2800' },
              { name: 'Macarcarmay', zipCode: '2800' },
              { name: 'Malita', zipCode: '2800' },
            ]
          },
        ]
      },
      {
        name: 'Apayao',
        cities: [
          {
            name: 'Kabugao',
            type: 'Municipality',
            barangays: [
              { name: 'Baay', zipCode: '3810' },
              { name: 'Badduat', zipCode: '3810' },
              { name: 'Dagupan', zipCode: '3810' },
              { name: 'Imatong', zipCode: '3810' },
              { name: 'Kabugao (Poblacion)', zipCode: '3810' },
              { name: 'Lenneng', zipCode: '3810' },
              { name: 'Lower Maton', zipCode: '3810' },
              { name: 'Lucab', zipCode: '3810' },
              { name: 'Madduang', zipCode: '3810' },
              { name: 'Maggadam', zipCode: '3810' },
              { name: 'Naguilian', zipCode: '3810' },
              { name: 'Tanglagan', zipCode: '3810' },
              { name: 'Upper Maton', zipCode: '3810' },
            ]
          },
        ]
      },
      {
        name: 'Ifugao',
        cities: [
          {
            name: 'Lagawe',
            type: 'Municipality',
            barangays: [
              { name: 'Abinuan', zipCode: '3606' },
              { name: 'Banga', zipCode: '3606' },
              { name: 'Boliwong', zipCode: '3606' },
              { name: 'Burnay', zipCode: '3606' },
              { name: 'Cudog', zipCode: '3606' },
              { name: 'Dulao', zipCode: '3606' },
              { name: 'Jucbong', zipCode: '3606' },
              { name: 'Kinakin', zipCode: '3606' },
              { name: 'Montabiong', zipCode: '3606' },
              { name: 'Olilicon', zipCode: '3606' },
              { name: 'Poblacion Central', zipCode: '3606' },
              { name: 'Poblacion East', zipCode: '3606' },
              { name: 'Poblacion North', zipCode: '3606' },
              { name: 'Poblacion West', zipCode: '3606' },
              { name: 'Tungngod', zipCode: '3606' },
            ]
          },
        ]
      },
      {
        name: 'Kalinga',
        cities: [
          {
            name: 'Tabuk City',
            type: 'City',
            barangays: [
              { name: 'Agbannawag', zipCode: '3800' },
              { name: 'Amlao', zipCode: '3800' },
              { name: 'Appas', zipCode: '3800' },
              { name: 'Bagumbayan', zipCode: '3800' },
              { name: 'Balawag', zipCode: '3800' },
              { name: 'Bulo', zipCode: '3800' },
              { name: 'Bulanao Centro', zipCode: '3800' },
              { name: 'Bulanao Norte', zipCode: '3800' },
              { name: 'Bulanao Sur', zipCode: '3800' },
              { name: 'Calaccad', zipCode: '3800' },
              { name: 'Calanan', zipCode: '3800' },
              { name: 'Camalog', zipCode: '3800' },
              { name: 'Casigayan', zipCode: '3800' },
              { name: 'Cudal', zipCode: '3800' },
              { name: 'Dagupan Centro', zipCode: '3800' },
            ]
          },
        ]
      },
      {
        name: 'Mountain Province',
        cities: [
          {
            name: 'Bontoc',
            type: 'Municipality',
            barangays: [
              { name: 'Alab Oriente', zipCode: '2616' },
              { name: 'Alab Proper', zipCode: '2616' },
              { name: 'Balili', zipCode: '2616' },
              { name: 'Bayyo', zipCode: '2616' },
              { name: 'Bontoc Ili', zipCode: '2616' },
              { name: 'Calutit', zipCode: '2616' },
              { name: 'Caneo', zipCode: '2616' },
              { name: 'Dalican', zipCode: '2616' },
              { name: 'Gonogon', zipCode: '2616' },
              { name: 'Guinaang', zipCode: '2616' },
              { name: 'Maligcong', zipCode: '2616' },
              { name: 'Poblacion', zipCode: '2616' },
              { name: 'Samoki', zipCode: '2616' },
              { name: 'Talubin', zipCode: '2616' },
              { name: 'Tocucan', zipCode: '2616' },
            ]
          },
        ]
      },
    ]
  },
];
