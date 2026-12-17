const { Kategori, Makanan } = require('./models');

// Harga & gizi hanya perkiraan untuk contoh
const data = {
  'Makanan Pokok': [3, [['Nasi putih',4000,260,5],['Lontong',3000,190,3],['Mie goreng',10000,380,8],['Ubi rebus',3000,130,2]]],
  'Lauk': [3, [['Tempe goreng',2000,120,7],['Tahu goreng',2000,110,6],['Telur dadar',4000,150,10],['Ayam goreng',10000,260,25],['Ikan kembung',8000,200,21]]],
  'Sayur': [2, [['Sayur bayam',3000,50,3],['Tumis kangkung',4000,100,3],['Sayur asem',4000,80,3]]],
  'Buah & Minuman': [2, [['Pisang',2500,105,1],['Pepaya potong',4000,60,1],['Susu UHT',6000,130,6]]]
};

module.exports = async function seed() {
  if (await Kategori.count()) return;
  for (const [nama, [maksPorsi, daftar]] of Object.entries(data)) {
    const k = await Kategori.create({ nama, maksPorsi });
    await Makanan.bulkCreate(daftar.map(([nama, harga, kalori, protein]) => ({ nama, harga, kalori, protein, kategoriId: k.id })));
  }
};
