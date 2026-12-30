// Carta tomada del catálogo de WhatsApp de Fecturenza (27/12/2026).
// f = foto (img/), n = nombre, d = descripción, p = precio, a = precio anterior tachado, o = opciones que el propio catálogo menciona.
const ACOMP = "Puedes acompañarlo con: papa a la francesa, pataconas, croquetas de yuca, papa criolla, ensalada verde o ensalada dulce.";
const CARTA = [
  {sec: "Combos", items: [
    {f: "combo-express", n: "Combo Express", d: "Disponible de lunes a viernes. Emparedado mixto + limonada.", p: 19000, a: 25000},
    {f: "combo-brie", n: "Combo Brie", d: "Disponible de lunes a viernes. Sándwich brie de lomo fino + limonada.", p: 24000, a: 28000}]},
  {sec: "Hamburguesas", items: [
    {f: "fectuburger", n: "Fectuburger", d: "Lomo desmechado, doble queso, jamón, tocineta, cebolla caramelizada, tomate, lechuga, salsa de piña y rosada.", p: 21000},
    {f: "hamburguesa-cheddar", n: "Hamburguesa Cheddar", d: "Lomo desmechado, cebolla caramelizada, queso cheddar, cebolla, lechuga y tomate.", p: 18000},
    {f: "mexiburger", n: "Mexiburger", d: "Lomo desmechado, doble queso, jamón, tomate, lechuga, jalapeño, cebolla caramelizada, salsas y chicharrón. Junto a porción de papa francesa.", p: 25000}]},
  {sec: "Tacos", items: [
    {f: "tacos-criollos-papa", n: "Tacos criollos + Papa a la francesa", d: "4 tacos con carne y pollo, junto a guacamole y 3 quesos, más papa a la francesa.", p: 27000, a: 29000},
    {f: "tacos-mexicanos", n: "Tacos mexicanos + Papas a la francesa", d: "4 tacos con carne y pollo, junto a 3 quesos, chicharrón, guacamole, jalapeño y chile opcional, más papas a la francesa.", p: 31000, a: 36000, o: ["Chile", ["Con chile", "Sin chile"]]},
    {f: "tacos-criollos", n: "Tacos criollos", d: "4 tacos con carne y pollo, junto a guacamole y queso.", p: 24000}]},
  {sec: "Burritos", items: [
    {f: "burrito-relleno", n: "Burrito relleno", d: "Acompañado de pollo, carne, jamón y queso.", p: 16000},
    {f: "burrito-bbq", n: "Burrito con o sin BBQ", d: "Acompañado de carne, pollo, queso, cebolla, maíz tierno, lechuga y barbecue.", p: 18000, o: ["Salsa BBQ", ["Con BBQ", "Sin BBQ"]]}]},
  {sec: "Mazorcada", items: [
    {f: "mazorcada", n: "Mazorcada", d: "Pollo y carne desmechada, base de patacón maduro, 5 quesos, maíz tierno, 4 jamones, chicharrón, salchicha ranchera y platanitos maduros.", p: 28000},
    {f: "mazorcada-papas", n: "Mazorcada + Papas a la francesa", d: "Pollo y carne desmechada, base de patacón maduro, 5 quesos, maíz tierno, 4 jamones, chicharrón, salchicha ranchera y platanitos maduros, más papa a la francesa.", p: 31000}]},
  {sec: "Salchi o Choripapa", items: [
    {f: "salchipapa", n: "Salchipapa Premium", d: "Papas a la francesa, salchicha Brisa, junto a salsa de piña y queso Muster.", p: 17000},
    {f: "choripapa", n: "Choripapa VIP", d: "Chorizo Briza, junto a salsa de piña y queso Muster.", p: 19000}]},
  {sec: "Emparedados", items: [
    {f: "emparedado-mixto", n: "Emparedado mixto", d: "Dos quesos, maíz tierno, lechuga, tomate, 2 jamones, carne y pollo.", p: 16000},
    {f: "emparedado-pollo", n: "Emparedado de pollo", d: "Pechuga, 2 quesos, tomate y lechuga.", p: 11000},
    {f: "emparedado-carne", n: "Emparedado de carne", d: "2 quesos, lechuga, tomate y carne desmenuzada.", p: 10000}]},
  {sec: "Canastas", items: [
    {f: "canastas-rancheras", n: "Canastas rancheras", d: "3 canastas acompañadas de salchicha, maíz tierno y queso.", p: 21000},
    {f: "canastas-mexicanas", n: "Canastas mexicanas", d: "3 canastas acompañadas de pollo y carne, chorizo y pico de gallo, con o sin chile.", p: 30000, o: ["Chile", ["Con chile", "Sin chile"]]},
    {f: "canastas-pollo", n: "Canastas de pollo", d: "3 canastas acompañadas de pollo, maíz tierno y queso.", p: 21000}]},
  {sec: "Entradas - Fectonitos", items: [
    {f: "fectonitos-chimi", n: "Fectonitos chimichurri", d: "3 pataconcitos acompañados de chimichurri.", p: 10000},
    {f: "fectonitos-carne", n: "Fectonitos de carne", d: "3 pataconcitos acompañados de carne y salsa criolla.", p: 13000},
    {f: "fectonitos-pollo", n: "Fectonitos de pollo", d: "3 pataconcitos acompañados de pollo y salsa criolla.", p: 13000}]},
  {sec: "Cortes de res", items: [
    {f: "punta-anca", n: "Punta de anca", d: ACOMP, p: 51000},
    {f: "picana", n: "Picaña", d: ACOMP, p: 41000},
    {f: "lomo-fino", n: "Lomo fino de res", d: ACOMP, p: 51000}]},
  {sec: "Camarones", items: [
    {f: "camaron-ajillo", n: "Camarón al ajillo", d: "3 canastas de patacón, acompañado de papas a la francesa.", p: 31000},
    {f: "ceviche", n: "Ceviche de camarón", d: "Acompañado de chips de plátano verde.", p: 31000}]},
  {sec: "Pescado", items: [
    {f: "trucha", n: "Trucha al ajillo, beurremonte o mielmostaza", d: "Acompañada de papas a la francesa y patacón.", p: 36000, o: ["Preparación", ["Al ajillo", "Beurremonte", "Mielmostaza"]]},
    {f: "salmon", n: "Salmón", d: "En crema de coco, al ajillo o beurremonte. Acompañado de papa a la francesa y patacón.", p: 41000, o: ["Preparación", ["Crema de coco", "Al ajillo", "Beurremonte"]]}]},
  {sec: "Pechuga", items: [
    {f: "pechuga", n: "Pechuga gratinada", d: "Acompañada de papas a la francesa y patacón.", p: 35000}]},
  {sec: "Filetes", items: [
    {f: "filete-cerdo", n: "Filete de cerdo", d: "Con chimichurri, acompañado de papas a la francesa y patacón.", p: 31000}]},
  {sec: "Porcheta", items: [
    {f: "porcheta", n: "Porcheta francés de cerdo", d: "", p: 46000}]},
  {sec: "Coca-Cola", items: [
    {f: "cocacola", n: "Coca-Cola 1.5 LT", d: "Botella 1.5 LT.", p: 10000}]},
  {sec: "Jugos en leche", items: [
    {f: "guanabana-leche", n: "Guanábana en leche", d: "12 onzas.", p: 8000},
    {f: "mango-leche", n: "Mango en leche", d: "12 onzas.", p: 8000},
    {f: "fresa-leche", n: "Fresa en leche", d: "", p: 8000}]},
  {sec: "Jugos en agua", items: [
    {f: "guanabana-agua", n: "Guanábana en agua", d: "12 onzas.", p: 7000},
    {f: "maracuya-agua", n: "Maracuyá en agua", d: "12 onzas.", p: 7000},
    {f: "fresa-agua", n: "Fresa en agua", d: "", p: 7000}]},
  {sec: "Granizados", items: [
    {f: "granizado-brasileno", n: "Granizado Brasileño", d: "Granizado a base de limón + gomas x 16 onz.", p: 12500},
    {f: "granizado-mandarina", n: "Granizado de mandarina", d: "Granizado de mandarina + gomas x 16 onz.", p: 12500},
    {f: "granizado-cereza", n: "Granizado de cereza", d: "Granizado de cereza + gomas y cereza x 16 onz.", p: 12500}]},
  {sec: "Nevados", items: [
    {f: "nevado-cafe", n: "Nevado de café", d: "Granizado de café + chantilly + 2 galletas x 16 onz.", p: 15000},
    {f: "nevado-oreo", n: "Nevado de Oreo", d: "Granizado de Oreo + chantilly + galleta en trozo x 16 onz.", p: 14000},
    {f: "nevado-milo", n: "Nevado de Milo", d: "Granizado de Milo + chantilly + dos galletas.", p: 15000}]},
  {sec: "Colección amigo secreto", items: [
    {f: "amigo-cereza", n: "Combo Cereza", d: "Bolsa de regalo + granizado de cereza + sándwich de jamón y doble queso.", p: 20000},
    {f: "amigo-coco", n: "Combo Limonada de coco", d: "Granizado de limonada de coco + sándwich de jamón y doble queso.", p: 21000},
    {f: "amigo-mandarina", n: "Combo Mandarina", d: "Bolsa de regalo + granizado de mandarina + sándwich de jamón con doble queso.", p: 20000}]}
];

// Locales que hoy salen en la portada de servicioghost.es (nombre, información, logo, fondo, ajuste del logo).
const LOCALES = [
  {id: "fecturenza", n: "Fecturenza", info: "Restaurante", logo: "img/logo.webp", bg: "#000", est: "--a:1;--z:1;--x:50;--y:50", cats: ["rapida", "parrilla", "mexicana"]},
  {id: "atemporal", n: "Atemporal Coffee", info: "Cafetería · 30-45 min", logo: "assets/logos/1792271244680-8t9fpt.webp", bg: "#000", est: "--a:2.745;--z:1;--x:50;--y:50", cats: ["cafe"]},
  {id: "tricarne", n: "Tricarne", info: "Hamburguesas · 35-45 min", logo: "assets/logos/1792041810487-kiml40.webp", bg: "#7a6551", est: "--a:2.359;--z:1;--x:50;--y:50", cats: ["rapida"]},
  {id: "dbarrio", n: "Granizados D’Barrio", info: "Granizados y snacks", logo: "assets/granizados-dbarrio/portada.webp", bg: "#261b18", est: "--a:0.914;--z:1.02;--x:50;--y:0", cats: ["helados"]},
  {id: "lucarnes", n: "Piqueteadero Lucarnes", info: "Parrilla · 35-45 min", logo: "assets/logos/1792040883183-h7jach.webp", bg: "#48280f", est: "--a:2.359;--z:1;--x:50;--y:50", cats: ["parrilla"]},
  {id: "nana", n: "Las Ricuras de Nana", info: "Rápida · 30-45 min", logo: "assets/logos/1792041972778-ahj032.webp", bg: "#f4eedf", est: "--a:1.79;--z:1;--x:50;--y:50", cats: ["rapida"]}
];
