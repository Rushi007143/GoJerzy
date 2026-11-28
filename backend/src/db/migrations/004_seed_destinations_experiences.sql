-- New built-in destinations and ready-made experiences, so they can be
-- managed (hidden, featured, priced, edited) in the admin.
-- Content lives in the website until an admin edits it.
INSERT INTO tours (slug, name, region, sort_order) VALUES
  ('weehawken', 'Weehawken', 'new-jersey', 75),
  ('paterson-great-falls', 'Paterson Great Falls', 'new-jersey', 112),
  ('grounds-for-sculpture', 'Grounds For Sculpture', 'new-jersey', 114),
  ('palisades-interstate-park', 'Palisades Interstate Park', 'new-jersey', 116),
  ('delaware-water-gap', 'Delaware Water Gap', 'new-jersey', 118),
  ('cape-may', 'Cape May', 'new-jersey', 122),
  ('asbury-park', 'Asbury Park', 'new-jersey', 124),
  ('point-pleasant-beach', 'Point Pleasant Beach', 'new-jersey', 126),
  ('jersey-shore', 'The Jersey Shore', 'new-jersey', 128),
  ('rockefeller-center', 'Rockefeller Center', 'new-york', 22),
  ('ellis-island', 'Ellis Island', 'new-york', 42),
  ('dumbo', 'DUMBO', 'new-york', 52),
  ('brooklyn-heights', 'Brooklyn Heights', 'new-york', 54),
  ('high-line-hudson-yards', 'The High Line & Hudson Yards', 'new-york', 62),
  ('flushing-meadows', 'Queens & Flushing Meadows', 'new-york', 64),
  ('hudson-valley', 'Hudson Valley', 'new-york', 66),
  ('beacon', 'Beacon', 'new-york', 67),
  ('cold-spring', 'Cold Spring', 'new-york', 68),
  ('catskills', 'The Catskills', 'new-york', 69),
  ('poconos', 'The Poconos', 'pennsylvania', 132),
  ('new-hope-bucks-county', 'New Hope & Bucks County', 'pennsylvania', 134),
  ('lancaster', 'Lancaster County', 'pennsylvania', 136),
  ('mystic', 'Mystic, Connecticut', 'long-distance', 138)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO experiences (slug, name, sort_order, is_featured) VALUES
  ('new-jersey-discovery', 'New Jersey Discovery', 10, true),
  ('new-york-city-classic', 'New York City Classic', 20, true),
  ('nyc-and-new-jersey-2-days', 'NYC & New Jersey Experience', 30, true),
  ('philadelphia-getaway', 'Philadelphia Getaway', 40, false),
  ('new-jersey-coastal-experience', 'New Jersey Coastal Experience', 50, false),
  ('hudson-valley-escape', 'Hudson Valley Escape', 60, false),
  ('poconos-mountain-getaway', 'Poconos Mountain Getaway', 70, false),
  ('washington-dc-experience', 'Washington DC Experience', 80, false),
  ('niagara-falls-road-trip', 'Niagara Falls Road Trip', 90, true)
ON CONFLICT (slug) DO NOTHING;
