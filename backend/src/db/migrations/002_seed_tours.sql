-- Built-in destinations, so prices and visibility can be managed in the admin.
-- Prices start empty: the website shows no price until one is set.
INSERT INTO tours (slug, name, region, sort_order) VALUES
  ('manhattan', 'Manhattan', 'new-york', 10),
  ('times-square', 'Times Square', 'new-york', 20),
  ('central-park', 'Central Park', 'new-york', 30),
  ('statue-of-liberty', 'Statue of Liberty', 'new-york', 40),
  ('brooklyn-bridge', 'Brooklyn Bridge', 'new-york', 50),
  ('one-world-trade-center', 'One World Trade Center', 'new-york', 60),
  ('jersey-city-waterfront', 'Jersey City waterfront', 'new-jersey', 70),
  ('hoboken', 'Hoboken', 'new-jersey', 80),
  ('liberty-state-park', 'Liberty State Park', 'new-jersey', 90),
  ('princeton', 'Princeton', 'new-jersey', 100),
  ('atlantic-city', 'Atlantic City', 'new-jersey', 110),
  ('niagara-falls', 'Niagara Falls', 'long-distance', 120),
  ('philadelphia', 'Philadelphia', 'long-distance', 130),
  ('washington-dc', 'Washington, DC', 'long-distance', 140)
ON CONFLICT (slug) DO NOTHING;
