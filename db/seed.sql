-- Customer List (from the MQuest spreadsheet). Department / Site / Contact
-- Person are partly filled from past service calls – please complete them in
-- the staff area (Customers page) or here before going live.
INSERT INTO customers (name, address, unit_no, postal_code, site, department, contact_person, contact_phone) VALUES
 ('National Library Building / Lee Kong Chian Reference Library','100 Victoria Street','','188064','100 Victoria Street','Library Operations','Tan','11234556'),
 ('Yishun Public Library','930 Yishun Ave 2, North Wing, Northpoint City','#04-01','769098','#04-01, Northpoint City','Library Operations','Tan Ah Kow','91111111'),
 ('Sembawang Public Library','30 Sembawang Dr, Sun Plaza','#05-01','757713','#05-01, Sun Plaza','Library Operations','Chan Meng Seng','91234567'),
 ('Woodlands Regional Library','900 S Woodlands Dr, Civic Centre','#01-03','730900','#01-03, Civic Centre','Library Operations','',''),
 ('Bishan Public Library','5 Bishan Pl','#01-01','579841','#01-01, 5 Bishan Pl','Library Operations','Goh Chin Chye','91234567'),
 ('Bedok Public Library','11 Bedok North Street 1, Heartbeat@Bedok','#02-03 & #03-04','469662','#02-03 & #03-04, Heartbeat@Bedok','Library Operations','Tan Ah Peng','91111111'),
 ('Tampines Public Library','1 Tampines Walk, Our Tampines Hub','#02-01','528523','#02-01, Our Tampines Hub','Library Operations','Tan Ah Kow','91111111'),
 ('Pasir Ris Public Library','1 Pasir Ris Central Street 3, White Sands','#04-01/06','518457','#04-01/06, White Sands','Library Operations','',''),
 ('Seng Kang Public Library','1 Sengkang Square','#03-28','545078','#03-28, 1 Sengkang Square','Library Operations','',''),
 ('Clementi Public Library','3155 Commonwealth Avenue West, The Clementi Mall','#05-13/14/15','129588','#05-13/14/15, The Clementi Mall','Library Operations','',''),
 ('Jurong West Public Library','60 Jurong West Central 3','#01-03','648346','#01-03, 60 Jurong West Central 3','Library Operations','',''),
 ('Bukit Panjang Public Library','1 Jelebu Road, Bukit Panjang Plaza','#04-04 & 16/17','677743','#04-04 & 16/17, Bukit Panjang Plaza','Library Operations','',''),
 ('Harbourfront Public Library','1 HarbourFront Walk, VivoCity','#03-05','098585','#03-05, VivoCity','Library Operations','',''),
 ('Orchard Community Library','277 Orchard Rd, orchardgateway','#03-12 / #04-11','238858','#03-12 / #04-11, orchardgateway','Library Operations','',''),
 ('Serangoon Public Library','23 Serangoon Central, NEX','#04-82/83','556083','#04-82/83, NEX','Library Operations','','')
ON CONFLICT (name) DO NOTHING;
