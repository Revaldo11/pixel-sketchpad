with r as (
  insert into public.changelog_releases (version, kind, summary, released_at) values
    ('Unreleased', 'NEXT',  'Sudah masuk ke main, belum dirilis.', null),
    ('v1.1.0',     'MINOR', 'Sekarang bisa undo dan redo, serta menyimpan gambar sebagai PNG.', '2026-12-19'),
    ('v1.0.1',     'PATCH', 'Perbaikan bug kanvas dan pembaruan keamanan.', '2026-12-10'),
    ('v1.0.0',     'MAJOR', 'Rilis pertama Pixel Sketchpad.', '2026-12-01')
  returning id, version
)
insert into public.changelog_entries (release_id, category, text, ref, position)
select r.id, e.category::public.changelog_category, e.text, e.ref, e.position
from r
join (values
  ('Unreleased', 'Added',       'Palet warna kustom', null, 0),

  ('v1.1.0', 'Added',       'Undo dan redo untuk setiap goresan', '#12', 0),
  ('v1.1.0', 'Added',       'Ekspor kanvas ke file PNG', '#14', 1),
  ('v1.1.0', 'Added',       'Pintasan Ctrl+Z dan Ctrl+Y', null, 2),
  ('v1.1.0', 'Changed',     'Ukuran grid default dari 16×16 menjadi 32×32', null, 3),
  ('v1.1.0', 'Performance', 'Rendering kanvas lebih cepat pada grid besar', null, 4),

  ('v1.0.1', 'Fixed',    'Warna tidak tersimpan setelah ganti alat', '#9', 0),
  ('v1.0.1', 'Fixed',    'Kanvas bergeser saat jendela di-resize', '#10', 1),
  ('v1.0.1', 'Security', 'Pembaruan dependensi yang memiliki celah keamanan', null, 2),

  ('v1.0.0', 'Added', 'Kanvas pixel dengan grid', null, 0),
  ('v1.0.0', 'Added', 'Alat pensil, penghapus, dan fill', null, 1),
  ('v1.0.0', 'Added', 'Pemilih warna', null, 2),
  ('v1.0.0', 'Added', 'Tombol bersihkan kanvas', null, 3)
) as e(version, category, text, ref, position) on e.version = r.version;
