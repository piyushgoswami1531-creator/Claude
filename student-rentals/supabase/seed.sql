-- 8 FAKE listings so the site has something to show. Not real places, prices or distances.
-- Delete all of them at any time with:
--   delete from public.listings where slug like 'demo-%';

insert into public.listings (slug, title, description, type, rent, deposit, area_id, gender, furnishing, sharing, amenities, house_rules, available_from, map_url, photos, is_featured, is_published, created_at) values
  ('demo-sunny-corner-pg', '[DEMO] Sunny Corner PG', 'This is a sample listing used to show how the site looks. It is not a real place and cannot be rented.', 'pg', 7500, 7500, (select id from public.areas where name = 'Gharuan'), 'boys', 'full', 'double', '{wifi,meals,laundry,geyser,ro_water,power_backup,study_table}', E'Sample rule: gate closes at 10 pm\nSample rule: no smoking indoors\nSample rule: guests till 8 pm', null, 'https://www.google.com/maps/search/?api=1&query=Kharar+Punjab', '[{"path": "/demo/r1-a.jpg", "width": 1200, "height": 900}, {"path": "/demo/r1-b.jpg", "width": 1200, "height": 900}]', true, true, now() - interval '0 hours'),
  ('demo-quiet-single-room', '[DEMO] Quiet Single Room', 'This is a sample listing used to show how the site looks. It is not a real place and cannot be rented.', 'room', 6000, 6000, (select id from public.areas where name = 'Khanpur'), 'any', 'semi', 'single', '{wifi,geyser,study_table,parking}', E'Sample rule: gate closes at 10 pm\nSample rule: no smoking indoors\nSample rule: guests till 8 pm', null, 'https://www.google.com/maps/search/?api=1&query=Kharar+Punjab', '[{"path": "/demo/r2-a.jpg", "width": 1200, "height": 900}, {"path": "/demo/r2-b.jpg", "width": 1200, "height": 900}]', true, true, now() - interval '1 hours'),
  ('demo-two-room-flat', '[DEMO] Two Room Flat with Balcony', 'This is a sample listing used to show how the site looks. It is not a real place and cannot be rented.', 'flat', 16000, 32000, (select id from public.areas where name = 'Sunny Enclave'), 'any', 'semi', null, '{kitchen,balcony,parking,geyser,attached_bathroom}', E'Sample rule: gate closes at 10 pm\nSample rule: no smoking indoors\nSample rule: guests till 8 pm', null, 'https://www.google.com/maps/search/?api=1&query=Kharar+Punjab', '[{"path": "/demo/r3-a.jpg", "width": 1200, "height": 900}, {"path": "/demo/r3-b.jpg", "width": 1200, "height": 900}]', true, true, now() - interval '2 hours'),
  ('demo-green-door-girls-pg', '[DEMO] Green Door Girls PG', 'This is a sample listing used to show how the site looks. It is not a real place and cannot be rented.', 'pg', 9500, 5000, (select id from public.areas where name = 'Gharuan'), 'girls', 'full', 'single', '{wifi,ac,meals,laundry,cctv,housekeeping,attached_bathroom,power_backup,study_table}', E'Sample rule: gate closes at 10 pm\nSample rule: no smoking indoors\nSample rule: guests till 8 pm', null, 'https://www.google.com/maps/search/?api=1&query=Kharar+Punjab', '[{"path": "/demo/r4-a.jpg", "width": 1200, "height": 900}, {"path": "/demo/r4-b.jpg", "width": 1200, "height": 900}]', true, true, now() - interval '3 hours'),
  ('demo-budget-triple-room', '[DEMO] Budget Triple Room', 'This is a sample listing used to show how the site looks. It is not a real place and cannot be rented.', 'pg', 4500, 4500, (select id from public.areas where name = 'Kharar Bus Stand'), 'boys', 'full', 'triple', '{wifi,ro_water,geyser,meals}', E'Sample rule: gate closes at 10 pm\nSample rule: no smoking indoors\nSample rule: guests till 8 pm', null, 'https://www.google.com/maps/search/?api=1&query=Kharar+Punjab', '[{"path": "/demo/r5-a.jpg", "width": 1200, "height": 900}, {"path": "/demo/r5-b.jpg", "width": 1200, "height": 900}]', false, true, now() - interval '4 hours'),
  ('demo-family-house', '[DEMO] Three Bedroom House for a Group', 'This is a sample listing used to show how the site looks. It is not a real place and cannot be rented.', 'house', 28000, 56000, (select id from public.areas where name = 'Santemajra'), 'any', 'unfurnished', null, '{kitchen,parking,balcony,geyser}', E'Sample rule: gate closes at 10 pm\nSample rule: no smoking indoors\nSample rule: guests till 8 pm', null, 'https://www.google.com/maps/search/?api=1&query=Kharar+Punjab', '[{"path": "/demo/r6-a.jpg", "width": 1200, "height": 900}, {"path": "/demo/r6-b.jpg", "width": 1200, "height": 900}]', false, true, now() - interval '5 hours'),
  ('demo-terrace-room', '[DEMO] Terrace Room', 'This is a sample listing used to show how the site looks. It is not a real place and cannot be rented.', 'room', 5500, 5500, (select id from public.areas where name = 'Landran Road'), 'girls', 'semi', 'double', '{wifi,geyser,balcony,ro_water}', E'Sample rule: gate closes at 10 pm\nSample rule: no smoking indoors\nSample rule: guests till 8 pm', null, 'https://www.google.com/maps/search/?api=1&query=Kharar+Punjab', '[{"path": "/demo/r7-a.jpg", "width": 1200, "height": 900}, {"path": "/demo/r7-b.jpg", "width": 1200, "height": 900}]', false, true, now() - interval '6 hours'),
  ('demo-furnished-studio', '[DEMO] Furnished Studio Flat', 'This is a sample listing used to show how the site looks. It is not a real place and cannot be rented.', 'flat', 12500, 25000, (select id from public.areas where name = 'Gillco Valley'), 'any', 'full', 'single', '{wifi,ac,kitchen,fridge,attached_bathroom,geyser,power_backup,parking}', E'Sample rule: gate closes at 10 pm\nSample rule: no smoking indoors\nSample rule: guests till 8 pm', null, 'https://www.google.com/maps/search/?api=1&query=Kharar+Punjab', '[{"path": "/demo/r8-a.jpg", "width": 1200, "height": 900}, {"path": "/demo/r8-b.jpg", "width": 1200, "height": 900}]', false, true, now() - interval '7 hours');

insert into public.listing_colleges (listing_id, college_id, distance_km)
select l.id, c.id, d.km from (values
  ('demo-sunny-corner-pg', 'cu', 0.8),
  ('demo-sunny-corner-pg', 'sgc', 6.5),
  ('demo-sunny-corner-pg', 'rbu', 9.0),
  ('demo-quiet-single-room', 'cu', 4.2),
  ('demo-quiet-single-room', 'sgc', 3.1),
  ('demo-quiet-single-room', 'rbu', 6.8),
  ('demo-two-room-flat', 'cu', 8.5),
  ('demo-two-room-flat', 'sgc', 4.0),
  ('demo-two-room-flat', 'rbu', 3.2),
  ('demo-green-door-girls-pg', 'cu', 1.2),
  ('demo-green-door-girls-pg', 'sgc', 6.9),
  ('demo-green-door-girls-pg', 'rbu', 9.4),
  ('demo-budget-triple-room', 'cu', 7.0),
  ('demo-budget-triple-room', 'sgc', 2.2),
  ('demo-budget-triple-room', 'rbu', 4.6),
  ('demo-family-house', 'cu', 9.8),
  ('demo-family-house', 'sgc', 4.4),
  ('demo-family-house', 'rbu', 2.6),
  ('demo-terrace-room', 'cu', 11.0),
  ('demo-terrace-room', 'sgc', 5.2),
  ('demo-terrace-room', 'rbu', 4.1),
  ('demo-furnished-studio', 'cu', 8.1),
  ('demo-furnished-studio', 'sgc', 3.6),
  ('demo-furnished-studio', 'rbu', 3.9)
) as d (listing_slug, college_slug, km)
join public.listings l on l.slug = d.listing_slug
join public.colleges c on c.slug = d.college_slug;
