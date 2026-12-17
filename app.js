const express = require('express');
const layouts = require('express-ejs-layouts');
const fs = require('fs/promises');
const path = require('path');
const { sequelize, Kategori, Makanan, Rencana } = require('./models');
const { HematPlanner, SeimbangPlanner } = require('./services/planner');
const seed = require('./seed');

const app = express();
const LOG = path.join(__dirname, 'data/riwayat.log');
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(layouts);
app.set('layout', 'layout');
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

const jalankan = fn => (req, res, next) => fn(req, res, next).catch(next);
const galat = (res, pesan, kode = 400) => res.status(kode).render('error', { pesan });

app.get('/', jalankan(async (req, res) => {
  const [jumlahMenu, jumlahRencana] = await Promise.all([Makanan.count(), Rencana.count()]);
  res.render('home', { jumlahMenu, jumlahRencana });
}));

app.get('/rencana/baru', (req, res) => res.render('form'));

app.post('/rencana', jalankan(async (req, res) => {
  const target = Number(req.body.targetKalori), anggaran = Number(req.body.anggaran);
  if (!(target >= 1200 && target <= 4000) || !(anggaran > 0))
    return galat(res, 'Target kalori harus 1200-4000 kkal dan anggaran lebih dari 0.');
  const Planner = req.body.metode === 'seimbang' ? SeimbangPlanner : HematPlanner;
  const daftar = await Makanan.findAll({ include: Kategori });
  const hasil = new Planner(target, anggaran).susun(daftar);
  const rencana = await sequelize.transaction(async transaction => {
    const r = await Rencana.create({ metode: hasil.metode, targetKalori: target, anggaran,
      totalKalori: hasil.totalKalori, totalHarga: hasil.totalHarga }, { transaction });
    for (const i of hasil.items)
      await r.addMakanan(i.makanan, { through: { porsi: i.porsi }, transaction });
    return r;
  });
  await fs.appendFile(LOG, `${new Date().toISOString()} #${rencana.id} ${hasil.metode} ${hasil.totalKalori} kkal Rp${hasil.totalHarga}\n`);
  res.render('hasil', { hasil, target, anggaran });
}));

app.get('/riwayat', jalankan(async (req, res) => {
  const [rencana, log] = await Promise.all([
    Rencana.findAll({ include: Makanan, order: [['id', 'DESC']] }),
    fs.readFile(LOG, 'utf8').catch(e => { if (e.code === 'ENOENT') return ''; throw e; })
  ]);
  res.render('riwayat', { rencana, log });
}));

// CRUD Makanan
const formMenu = async (res, menu) => res.render('menu-form', { menu, kategori: await Kategori.findAll() });
const isian = b => ({ nama: (b.nama || '').trim(), harga: b.harga, kalori: b.kalori, protein: b.protein, kategoriId: b.kategoriId });

app.get('/menu', jalankan(async (req, res) =>
  res.render('menu', { daftar: await Makanan.findAll({ include: Kategori, order: [['kategoriId', 'ASC'], ['nama', 'ASC']] }) })));
app.get('/menu/baru', jalankan(async (req, res) => formMenu(res, null)));
app.post('/menu', jalankan(async (req, res) => { await Makanan.create(isian(req.body)); res.redirect('/menu'); }));
app.get('/menu/:id/edit', jalankan(async (req, res) => {
  const menu = await Makanan.findByPk(req.params.id);
  return menu ? formMenu(res, menu) : galat(res, 'Menu tidak ditemukan.', 404);
}));
app.post('/menu/:id', jalankan(async (req, res) => {
  const menu = await Makanan.findByPk(req.params.id);
  if (!menu) return galat(res, 'Menu tidak ditemukan.', 404);
  await menu.update(isian(req.body));
  res.redirect('/menu');
}));
app.post('/menu/:id/hapus', jalankan(async (req, res) => {
  await Makanan.destroy({ where: { id: req.params.id } });
  res.redirect('/menu');
}));

app.use((err, req, res, next) => { console.error(err); galat(res, 'Terjadi kesalahan: ' + err.message, 500); });

(async () => {
  await fs.mkdir(path.join(__dirname, 'data'), { recursive: true });
  await sequelize.sync();
  await seed();
  app.listen(3000, () => console.log('HematMenu: http://localhost:3000'));
})().catch(console.error);
