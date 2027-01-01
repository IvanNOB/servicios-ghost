/* =====================================================================
   Servicios Ghost — Configuración y datos
   ---------------------------------------------------------------------
   Este archivo concentra TODO lo que normalmente querrás editar.
   No necesitas tocar app.js ni style.css para cambiar el negocio.
   ===================================================================== */

/* ---------------------------------------------------------------------
   NÚMERO DE WHATSAPP
   ---------------------------------------------------------------------
   Escribe el número en formato internacional SIN el signo "+",
   sin espacios y sin guiones.

   Estructura: código de país + número.
   Ejemplo para Colombia (código 57) con el celular 300 123 4567:

        573001234567

   Cambia el valor de abajo por el número real de Servicios Ghost.
--------------------------------------------------------------------- */
const WHATSAPP = "573214286626";

/* Nombre del negocio (aparece en el logo y en el mensaje de WhatsApp). */
const NOMBRE_NEGOCIO = "Servicios Ghost";

/* ---------------------------------------------------------------------
   RESTAURANTES
   ---------------------------------------------------------------------
   Para AGREGAR un restaurante nuevo, copia uno de los bloques { ... }
   de abajo, pégalo dentro del array y cambia sus valores.

   Campos de cada restaurante:
     id      -> identificador único (texto corto, sin espacios).
     nombre  -> nombre visible del restaurante.
     cat     -> categoría (se usa también para los chips de filtro).
     tiempo  -> tiempo estimado de entrega (texto libre).
     abierto -> true si está abierto, false si está cerrado.
     color   -> color de la portada cuando NO hay imagen (hex).
     desc    -> descripción corta.
     logo    -> URL de imagen de portada (opcional; deja "" si no tienes).
     carta   -> array de secciones. Cada sección tiene:
                  sec   -> nombre de la sección (ej. "Obleas").
                  items -> array de platos, cada uno con:
                             id -> identificador único del plato.
                             n  -> nombre del plato.
                             d  -> descripción corta.
                             p  -> precio en pesos (número, sin puntos).
                             foto     -> URL de la foto (opcional).
                             opciones -> lo que elige el cliente (opcional), ej.
                               [{ nombre: "Tamaño", opciones: [{ n: "Personal" },
                                 { n: "Grande", precio: 5000 }] }]
                               (precio = lo que SUMA esa opción).

   Lo más fácil: pegar la carta en el panel (“Pegar carta”) en vez de
   escribirla aquí. Lo guardado en el panel tiene prioridad sobre este archivo.
--------------------------------------------------------------------- */

/* ---------------------------------------------------------------------
   PROMOCIONES (franja del inicio)
   ---------------------------------------------------------------------
   Edita, agrega o quita bloques. Cada promo tiene:
     titulo -> texto principal corto.
     texto  -> descripción breve.
     emoji  -> ícono (opcional).
   Si dejas el array vacío ([]) no se muestra la franja.
--------------------------------------------------------------------- */
const PROMOCIONES = [
  { titulo: "Combos del día", texto: "Pide tus favoritos y ahorra." },
  { titulo: "Domicilio rápido", texto: "A tu puerta en Cartagena del Chairá." },
  { titulo: "Pide por WhatsApp", texto: "Confirmamos tu pedido al instante." },
];

// Salsas a elegir para las alitas de ZZ Chicken Wings (sin costo extra).
const ZZ_SALSAS = [
  { nombre: "Salsa", opciones: [
    { n: "BBQ picante" },
    { n: "Miel mostaza" },
    { n: "Maracuyá" },
  ] },
];

// Base a elegir para las micheladas de El Barril de Migue.
// Soda/Ginger: precio base; Cerveza: +$2.000 (de 14.000 a 16.000).
const MIGUE_MICHELADA = [
  { nombre: "Base", opciones: [
    { n: "Soda" },
    { n: "Ginger" },
    { n: "Cerveza", precio: 2000 },
  ] },
];

// Tamaños de los arroces de El Fénix. Precio base = personal ($25.000);
// cada opción suma la diferencia hasta su precio real.
const FENIX_TAMANOS = [
  { nombre: "Tamaño", opciones: [
    { n: "Personal" },                     // 25.000 (base)
    { n: "Mediano", precio: 5000 },        // 30.000
    { n: "Grande", precio: 15000 },        // 40.000
    { n: "Familiar", precio: 25000 },      // 50.000
  ] },
];

// Combo de arroz chino: elige proteína (sin costo) y tamaño. Base = $33.000.
const FENIX_COMBO_TAMANOS = [
  { nombre: "Proteína", opciones: [
    { n: "Costilla" },
    { n: "Pollo" },
  ] },
  { nombre: "Tamaño", opciones: [
    { n: "Personal" },                     // 33.000 (base)
    { n: "Mediano", precio: 11000 },       // 44.000
    { n: "Grande", precio: 21000 },        // 54.000
  ] },
];

// Pizzas de El Barril de Migue: sabor (mismo precio) + tamaño. Base = porción $11.000.
const MIGUE_PIZZA = [
  { nombre: "Sabor", opciones: [
    { n: "Hawaiana" }, { n: "Pardo's" }, { n: "Carnes frías" }, { n: "Mexicana" }, { n: "Vegetariana" },
    { n: "Napolitana" }, { n: "Criolla" }, { n: "Champiñón" }, { n: "Mixta" }, { n: "Tropical" },
  ] },
  { nombre: "Tamaño", opciones: [
    { n: "Porción" },                          // 11.000
    { n: "Personal (6 porciones)", precio: 4000 },   // 15.000
    { n: "Pequeña (4 porciones)", precio: 24000 },   // 35.000
    { n: "Mediana (6 porciones)", precio: 43000 },   // 54.000
    { n: "Grande (8 porciones)", precio: 59000 },    // 70.000
  ] },
];

// Tamaños de los arroces de El Doradito. Arroz chino base $18.000.
const DORADITO_TAMANOS = [
  { nombre: "Tamaño", opciones: [
    { n: "Personal" },                    // 18.000
    { n: "Mediano", precio: 7000 },       // 25.000
    { n: "Grande", precio: 12000 },       // 30.000
    { n: "Familiar", precio: 17000 },     // 35.000
    { n: "Gigante", precio: 22000 },      // 40.000
  ] },
];
// Arroz valenciano base $20.000.
const DORADITO_VALENCIANO = [
  { nombre: "Tamaño", opciones: [
    { n: "Personal" },                    // 20.000
    { n: "Mediano", precio: 5000 },       // 25.000
    { n: "Grande", precio: 10000 },       // 30.000
    { n: "Familiar", precio: 15000 },     // 35.000
    { n: "Gigante", precio: 20000 },      // 40.000
  ] },
];

const RESTAURANTES = [
  {
    id: "lucarnes",
    nombre: "Piqueteadero Lucarnes",
    cat: "Parrilla",
    tiempo: "35-45 min",
    abierto: true,
    color: "#f97316",
    desc: "Perros, picadas, hamburguesas, dorilocos y más. Comida de piqueteadero para compartir.",
    logo: "",
    carta: [
      {
        sec: "Delicias",
        items: [
          { id: "lu-super-perro", n: "Super Perro", d: "Chorizo brisa, quesillo, maíz tierno, tocineta, huevos de codorniz, cebolla, ripio de papa.", p: 18000 },
          { id: "lu-perra-caliente", n: "Perra Caliente", d: "Chorizo brisa, quesillo, maíz tierno, tocineta, huevos de codorniz, pollo y carne desmechada, cebolla, ripio de papa.", p: 24000 },
          { id: "lu-patacon", n: "Patacón con Todo", d: "Quesillo, maíz tierno, tocineta, huevos de codorniz, pollo y carne desmechada, chorizo ahumado.", p: 25000 },
          { id: "lu-salchiburguer-personal", n: "Salchiburguer Personal", d: "Carne de hamburguesa, chorizo brisa, tocineta, pollo y carne desmechada, salchicha rica, papa frita, quesillo, maíz tierno, huevo de codorniz, ripio de papa, salsas.", p: 30000 },
          { id: "lu-salchiburguer-duo", n: "Salchiburguer Dúo", d: "Carne de hamburguesa, chorizo brisa, tocineta, pollo y carne desmechada, salchicha rica, papa frita, quesillo, maíz tierno, huevo de codorniz, ripio de papa, salsas.", p: 43000 },
          { id: "lu-tacos", n: "Tacos Tradicionales", d: "5 tacos. Carne desmechada, pollo desmechado, guacamole, porción de papas.", p: 24000 },
          { id: "lu-burrito-mixto", n: "Burrito Mixto", d: "Carne desmechada, pollo desmechado, guacamole, porción de papas, maíz tierno, tocineta, quesillo.", p: 23000 },
          { id: "lu-arepa-mixta", n: "Arepa Mixta", d: "Carne y pollo desmechado, carne ahumada, chorizo, maíz tierno, quesillo.", p: 18000 },
        ],
      },
      {
        sec: "Especiales",
        items: [
          { id: "lu-costilla-bbq", n: "Costilla BBQ", d: "Acompañada de papas a la francesa, croquetas de yuca y ensalada.", p: 35000 },
          { id: "lu-pechuga-gratinada", n: "Pechuga Gratinada", d: "Acompañada de papas a la francesa, croquetas de yuca y ensalada.", p: 35000 },
          { id: "lu-pechuga-plancha", n: "Pechuga a la Plancha", d: "Acompañada de papas a la francesa, croquetas de yuca y ensalada.", p: 30000 },
          { id: "lu-picada-tradicional", n: "Picada Tradicional", d: "Acompañada de papas a la francesa, croquetas de yuca y ensalada.", p: 30000 },
          { id: "lu-filete-ahumado", n: "Filete Ahumado", d: "Acompañado de papas a la francesa, croquetas de yuca y ensalada.", p: 35000 },
        ],
      },
      {
        sec: "Dorilocos",
        items: [
          { id: "lu-doriloco-mixto", n: "Doriloco Mixto", d: "Carne, huevo de codorniz, maíz tierno, quesillo, tocineta, guacamole.", p: 22000 },
          { id: "lu-doriloco-duo", n: "Doriloco Dúo", d: "Carne y pollo desmechado, Dorito grande, huevo, maíz, guacamole, tocineta, quesillo.", p: 30000 },
          { id: "lu-doriloco-huevito", n: "Doriloco Huevito", d: "Carne y pollo desmechado, Dorito pequeño, 6 huevos de codorniz, maíz, tocineta, quesillo, guacamole.", p: 25000 },
          { id: "lu-papa-loca", n: "Papa Loca", d: "Carne y pollo desmechado, chorizo brisa, huevo de codorniz, papa, maíz, tocineta, quesillo, guacamole.", p: 26000 },
        ],
      },
      {
        sec: "Hamburguesas",
        items: [
          { id: "lu-ham-tradicional", n: "Tradicional", d: "130 g de carne, lechuga, tomate, quesillo, cebolla, ripio de papa, salsas.", p: 15000 },
          { id: "lu-ham-ranchera", n: "Ranchera", d: "Huevo frito, maíz tierno, tocineta. Más 130 g de carne, lechuga, tomate, quesillo, cebolla, ripio de papa, salsas.", p: 19000 },
          { id: "lu-ham-mexicana", n: "Mexicana", d: "Tocineta, jalapeños, salsas mexicanas. Más 130 g de carne, lechuga, tomate, quesillo, cebolla, ripio de papa, salsas.", p: 18000 },
          { id: "lu-ham-fantasma", n: "Fantasma", d: "Capa de quesillo fundido, tocineta y huevo de codorniz. Más 130 g de carne, lechuga, tomate, quesillo, cebolla, ripio de papa, salsas.", p: 20000 },
          { id: "lu-ham-de-la-casa", n: "De la Casa", d: "Carne ahumada, chorizo ahumado, maíz tierno, tocineta, papas a la francesa, tajadas de maduro, huevo de codorniz. Más 130 g de carne y salsas.", p: 25000 },
        ],
      },
      {
        sec: "Adicionales",
        items: [
          { id: "lu-ad-croquetas", n: "Croquetas de Yuca", d: "Porción adicional.", p: 7000 },
          { id: "lu-ad-papas", n: "Papas a la Francesa", d: "Porción adicional.", p: 7000 },
          { id: "lu-ad-codorniz", n: "Huevos de Codorniz", d: "Porción adicional.", p: 7000 },
          { id: "lu-ad-quesillo", n: "Quesillo", d: "Porción adicional.", p: 7000 },
        ],
      },
      {
        sec: "Bebidas",
        items: [
          { id: "lu-be-hit-personal", n: "Hit Personal", d: "Jugo Hit personal.", p: 5000 },
          { id: "lu-be-hit-caja", n: "Hit Caja", d: "Jugo Hit en caja.", p: 8000 },
          { id: "lu-be-limonada-peq", n: "Jarra Limonada Pequeña", d: "Limonada natural.", p: 6000 },
          { id: "lu-be-limonada-grande", n: "Jarra Limonada Grande", d: "Limonada natural.", p: 10000 },
          { id: "lu-be-coca-15", n: "Coca Cola 1.5 L", d: "Para compartir.", p: 9000 },
          { id: "lu-be-limonada-coco", n: "Limonada de Coco", d: "Jarra de limonada de coco.", p: 15000 },
          { id: "lu-be-cerezada", n: "Cerezada", d: "Bebida de cereza.", p: 13000 },
          { id: "lu-be-postobon", n: "Postobón Personal", d: "Varios sabores.", p: 5000 },
        ],
      },
    ],
  },

  {
    id: "tricarne",
    nombre: "Tricarne",
    cat: "Hamburguesas",
    tiempo: "35-45 min",
    abierto: true,
    color: "#92400e",
    desc: "Hamburguesas en pan o plátano, perros, carnes, arepas y antojos. ¡La casa de la tricarne!",
    logo: "",
    carta: [
      {
        sec: "Hamburguesas (pan o plátano)",
        items: [
          { id: "tc-ham-sencilla", n: "Sencilla", d: "(Res/cerdo/pollo), lechuga, tomate, cebolla, queso, mortadela, ripio.", p: 16000 },
          { id: "tc-ham-hawaiana", n: "Hawaiana", d: "(Res/cerdo/pollo), lechuga, tomate, cebolla, triple queso, jamón, piña, ripio.", p: 20000 },
          { id: "tc-ham-champinera", n: "Champiñera", d: "(Res/cerdo/pollo), lechuga, tomate, cebolla, queso, mortadela, ripio, champiñones, tocineta.", p: 23000 },
          { id: "tc-ham-doble", n: "Doble Carne", d: "Doble carne (res/cerdo/pollo), lechuga, tomate, cebolla, doble queso, mortadela, ripio.", p: 22000 },
          { id: "tc-ham-especial", n: "La Especial", d: "(Res/cerdo/pollo), lechuga, tomate, cebolla, doble queso, jamón, ripio, tocineta, huevo, papas francesa.", p: 25000 },
          { id: "tc-ham-pigmento", n: "Pigmento", d: "(Res/cerdo/pollo), ají, lechuga, tomate, cebolla, queso, mortadela, ripio, ranchera, tocineta, pimentón.", p: 25000 },
          { id: "tc-ham-tricarne", n: "Tricarne", d: "Carne de res, cerdo y pollo, lechuga, tomate, cebolla, doble queso, jamón, ripio, tocineta.", p: 27000 },
          { id: "tc-ham-de-mi-tierra", n: "De Mi Tierra", d: "Doble carne (res/cerdo/pollo), lechuga, tomate, cebolla, doble queso, jamón, ripio, chorizo, tocineta, maíz, huevo, papas francesa.", p: 29000 },
          { id: "tc-ham-mechuda", n: "La Mechuda", d: "Carne de hamburguesa, carne y pollo desmechado, lechuga, tomate, cebolla, tocineta, papas francesas, jamón, doble queso, ripio, huevo de codorniz y queso gratinado.", p: 35000 },
          { id: "tc-ham-porky", n: "La Porky", d: "(Res/cerdo/pollo), panceta, lechuga, tomate, cebolla, queso, jamón y ripio.", p: 24000 },
        ],
      },
      {
        sec: "Especiales",
        items: [
          { id: "tc-esp-canoa", n: "Canoa", d: "Carne y pollo desmechado, queso, huevo, maicitos y maduro asado.", p: 20000 },
          { id: "tc-esp-tortuga", n: "Tortuga", d: "Carne de hamburguesa, papas francesas, huevos, lechuga, suizo/chorizo.", p: 21000 },
          { id: "tc-esp-megatortuga", n: "Megatortuga", d: "Carne de hamburguesa, 1 alita rellena, patacón, papa francesa, huevo, suizo/chorizo, lechuga.", p: 32000 },
          { id: "tc-esp-mazorcada", n: "Mazorcada", d: "Carne y pollo desmechada, ranchera, ripio, maicitos, maduritos y huevo.", p: 22000 },
          { id: "tc-esp-alita-rellena", n: "Alita Rellena", d: "Alita, patacón y papas francesas.", p: 20000 },
          { id: "tc-esp-alita-doble", n: "Alita Doble", d: "2 alitas, patacón y papas francesas.", p: 27000 },
          { id: "tc-esp-patacono", n: "Patacono", d: "Patacón, carne y pollo desmechada, huevo, queso, chorizo, maicitos y papas francesas.", p: 28000 },
          { id: "tc-esp-el-antojo", n: "El Antojo", d: "Rancheras, papas francesas, huevos, ripio, quesillo, carne y pollo desmechado.", p: 32000 },
          { id: "tc-esp-doriloco", n: "Doriloco", d: "Dorilocos de la casa.", p: 25000 },
        ],
      },
      {
        sec: "Carnes",
        items: [
          { id: "tc-car-plancha", n: "Carne a la Plancha", d: "Patacón y papas francesas.", p: 35000 },
          { id: "tc-car-plancha-grat", n: "Carne a la Plancha Gratinada", d: "Triple queso, patacón y papas francesas.", p: 40000 },
          { id: "tc-car-filete-pollo", n: "Filete de Pollo", d: "Patacón y papas francesas.", p: 35000 },
          { id: "tc-car-filete-pollo-grat", n: "Filete de Pollo Gratinado", d: "Triple queso, patacón y papas francesas.", p: 40000 },
          { id: "tc-car-filete-cerdo", n: "Filete de Cerdo", d: "Patacón y papas francesas.", p: 35000 },
          { id: "tc-car-filete-cerdo-grat", n: "Filete de Cerdo Gratinado", d: "Triple queso, patacón y papas francesas.", p: 40000 },
          { id: "tc-car-filete-pollo-champ", n: "Filete de Pollo con Champiñones", d: "Champiñones, patacón y papas francesas.", p: 45000 },
          { id: "tc-car-filete-pollo-haw", n: "Filete de Pollo Hawaiano", d: "Queso, jamón, piña, patacón y papas francesas.", p: 45000 },
          { id: "tc-car-combo-alitas", n: "Combo Alitas BBQ", d: "Patacón y papas francesas.", p: 45000 },
          { id: "tc-car-costilla-ahumada", n: "Costilla Ahumada", d: "Patacón y papas francesas.", p: 45000 },
          { id: "tc-car-churrasco", n: "Churrasco", d: "Patacón y papas francesas.", p: 40000 },
          { id: "tc-car-picada-personal", n: "Picada Personal", d: "Res, cerdo, pollo, salchicha, chorizo, papas francesas, patacón y huevo.", p: 40000 },
          { id: "tc-car-trasteo", n: "Trasteo", d: "Res, cerdo, pollo, salchicha, chorizo, papas francesas, patacón, huevo y costilla.", p: 60000 },
        ],
      },
      {
        sec: "Perros Calientes",
        items: [
          { id: "tc-perro-americano", n: "Americano", d: "Americana, queso, ripio y huevo.", p: 15000 },
          { id: "tc-perro-super", n: "Super Perro", d: "Americana, tocineta, doble queso, cebolla, ripio, huevo.", p: 18000 },
          { id: "tc-perro-choriperro", n: "Choriperro", d: "Doble queso, chorizo, ripio, cebolla y huevo.", p: 18000 },
          { id: "tc-perro-perra", n: "Perra", d: "Carne y pollo desmechado, queso, ripio, huevo, maicitos.", p: 20000 },
          { id: "tc-perro-hawaiano", n: "Perro Hawaiano", d: "Americana, triple queso, jamón, piña, ripio, huevo.", p: 20000 },
          { id: "tc-perro-cachorra", n: "Cachorra", d: "Rancheras, carne desmechada, doble queso, tocineta, ripio, maicitos, huevo.", p: 25000 },
        ],
      },
      {
        sec: "Arepas",
        items: [
          { id: "tc-arepa-jyq", n: "Jamón y Queso", d: "Arepa de jamón y queso.", p: 6000 },
          { id: "tc-arepa-tradicional", n: "Tradicional", d: "Carne y pollo desmechado, chicharrón, queso y huevo.", p: 14000 },
          { id: "tc-arepa-ranchera", n: "Ranchera", d: "Carne y pollo desmechado, chicharrón, ranchera, queso, maicitos y huevo.", p: 16000 },
          { id: "tc-arepa-burger", n: "Arepa Burger", d: "(Res/cerdo/pollo), lechuga, tomate, cebolla, queso, mortadela, ripio.", p: 16000 },
        ],
      },
      {
        sec: "Otros Antojos",
        items: [
          { id: "tc-ant-salchipapa", n: "Salchipapa", d: "Salchicha, papas francesas, huevos.", p: 16000 },
          { id: "tc-ant-salchipapa-grat", n: "Salchipapa Gratinada", d: "Salchicha, papas francesas, huevos, queso.", p: 20000 },
          { id: "tc-ant-choripapa", n: "Choripapa", d: "Salchicha, papas francesas, huevos.", p: 17000 },
          { id: "tc-ant-choripapa-grat", n: "Choripapa Gratinada", d: "Salchicha, papas francesas, huevos, queso.", p: 21000 },
          { id: "tc-ant-salchosuiz", n: "Salchosuiz", d: "Salchicha, chorizo, suizo, papas francesas y huevos.", p: 23000 },
          { id: "tc-ant-papas-locas", n: "Papas Locas", d: "Papas con todo.", p: 25000 },
          { id: "tc-ant-la-caquetena", n: "La Caqueteña", d: "Panceta, queso, maduro, maíz y pico de gallo.", p: 16000 },
          { id: "tc-ant-criolla", n: "Criolla", d: "Carne y pollo desmechado, chorizo, queso, maicitos, papas francesas y huevo criollo.", p: 25000 },
          { id: "tc-ant-taco-tricarne", n: "Taco Tricarne", d: "Carne de hamburguesa, queso, mortadela, tomate, lechuga y cebolla.", p: 14000 },
          { id: "tc-ant-sandwich-pollo", n: "Sándwich Pollo", d: "Sándwich de pollo.", p: 12000 },
          { id: "tc-ant-burrito", n: "Burrito", d: "Burrito de la casa.", p: 18000 },
          { id: "tc-ant-suizo", n: "Suizo", d: "Suizo.", p: 12000 },
          { id: "tc-ant-chorizo", n: "Chorizo", d: "Chorizo.", p: 12000 },
        ],
      },
      {
        sec: "Adicionales",
        items: [
          { id: "tc-ad-papas", n: "Porción de Papas", d: "Porción adicional.", p: 8000 },
          { id: "tc-ad-ensalada", n: "Porción de Ensalada", d: "Porción adicional.", p: 6000 },
          { id: "tc-ad-huevos", n: "Porción de Huevos (7 uds.)", d: "Huevos de codorniz.", p: 7000 },
          { id: "tc-ad-quesuda", n: "La Quesuda", d: "Porción de queso.", p: 8000 },
          { id: "tc-ad-yuca", n: "Porción de Yuca", d: "Porción adicional.", p: 6000 },
        ],
      },
      {
        sec: "Bebidas",
        items: [
          { id: "tc-be-limonada-agua", n: "Limonadas y Jugos en Agua", d: "Sabores: hierbabuena, piña, mango, sandía, cítrica, fresa, cereza, maracuyá, panela, frutos rojos.", p: 8000 },
          { id: "tc-be-jugo-leche", n: "Jugos en Leche", d: "Sabores: guanábana, fresa, mango, maracuyá, Milo frío, Milo caliente.", p: 9000 },
          { id: "tc-be-sodas-italianas", n: "Sodas Italianas", d: "Sabores: mango biche, maracuyá, cereza.", p: 12000 },
          { id: "tc-be-micheladas", n: "Micheladas", d: "Sabores: cereza, maracuyá, mango biche, mora azul, sandía.", p: 14000 },
          { id: "tc-be-avena", n: "Avena", d: "Vaso de avena.", p: 9000 },
          { id: "tc-be-ginger", n: "Ginger", d: "Gaseosa Ginger.", p: 8000 },
          { id: "tc-be-escarchada", n: "Escarchada", d: "Bebida escarchada.", p: 8000 },
          { id: "tc-be-soda-tricarne", n: "Soda Tricarne", d: "Soda de la casa.", p: 12000 },
          { id: "tc-be-limonada-coco", n: "Limonada de Coco", d: "Limonada de coco.", p: 15000 },
          { id: "tc-be-mangonada", n: "Mangonada", d: "Bebida de mango.", p: 15000 },
        ],
      },
    ],
  },


  {
    id: "ricuras-de-nana",
    nombre: "Las Ricuras de Nana",
    cat: "Rápida",
    tiempo: "30-45 min",
    abierto: true,
    color: "#dc2626",
    desc: "Comidas rápidas: arepas, perros, hamburguesas, carnes y más.",
    logo: "",
    carta: [
      {
        sec: "Entradas",
        items: [
          { id: "rn-ent-huevos", n: "Porción de huevos", d: "Huevos de codorniz.", p: 7000 },
          { id: "rn-ent-papas", n: "Porción de papas", d: "Papas a la francesa.", p: 8000 },
          { id: "rn-ent-chicharrones", n: "Porción de chicharrones", d: "Porción de chicharrón.", p: 7000 },
          { id: "rn-ent-pataconas", n: "Pataconas con salsa de la casa", d: "Pataconas con salsa de la casa.", p: 7000 },
        ],
      },
      {
        sec: "Arepas",
        items: [
          { id: "rn-ar-queso-jamon", n: "Arepa con queso y jamón", d: "Queso y jamón.", p: 7000 },
          { id: "rn-ar-mixta", n: "Arepa mixta", d: "Queso, pollo, carne, chicharrón, huevo de codorniz.", p: 14000 },
          { id: "rn-ar-especial", n: "Arepa especial", d: "Queso, jamón, pollo, carne, chicharrón, maíz tierno, chorizo, huevo de codorniz.", p: 20000 },
          { id: "rn-ar-paisa", n: "Arepa paisa", d: "Queso, carne, pollo, chorizo, maíz tierno, chicharrón, maduro, huevo de codorniz.", p: 20000 },
          { id: "rn-ar-mexicana", n: "Arepa mexicana", d: "Queso, pollo, carne, chicharrón, jalapeños, huevo de codorniz.", p: 20000 },
          { id: "rn-ar-criolla", n: "Arepa criolla", d: "Queso, pollo, carne, chicharrón, maíz tierno, huevo frito, huevo de codorniz.", p: 20000 },
          { id: "rn-ar-ranchera", n: "Arepa ranchera", d: "Queso, carne, chicharrón, chorizo, huevo de codorniz.", p: 20000 },
          { id: "rn-ar-burguer", n: "Arepa burguer", d: "Queso, carne de hamburguesa, salsa de la casa, huevo de codorniz.", p: 12000 },
        ],
      },
      {
        sec: "Choripapas",
        items: [
          { id: "rn-ch-sencilla", n: "Choripapa sencilla", d: "Papa francesa, chorizo brisa, queso, huevo de codorniz.", p: 15000 },
          { id: "rn-ch-especial", n: "Choripapa especial", d: "Papa francesa, chorizo brisa, queso, tocineta, maíz tierno, huevo de codorniz.", p: 20000 },
        ],
      },
      {
        sec: "Perros Calientes",
        items: [
          { id: "rn-pe-sencillo", n: "Perro sencillo", d: "Salchicha, cebolla, ripio, queso y huevo de codorniz.", p: 15000 },
          { id: "rn-pe-especial", n: "Perro especial", d: "Chorizo, carne desmechada, cebolla, ripio, queso, tocineta, huevo de codorniz.", p: 25000 },
          { id: "rn-pe-perra", n: "Perra", d: "Carne, pollo desmechado, queso, maíz tierno, huevo de codorniz.", p: 20000 },
          { id: "rn-pe-de-la-casa", n: "Perro de la casa", d: "Papa francesa, chorizo, carne desmechada, pollo, tocineta, maduro, queso, maíz tierno, huevo de codorniz.", p: 30000 },
        ],
      },
      {
        sec: "Hamburguesas",
        items: [
          { id: "rn-ha-clasica", n: "Hamburguesa clásica", d: "Carne artesanal de res, ripio, queso, jamón, vegetales, huevo de codorniz.", p: 14000 },
          { id: "rn-ha-especial", n: "Hamburguesa especial", d: "Carne artesanal de res, queso, tocineta, carne desmechada, vegetales, ripio, huevo de codorniz.", p: 20000 },
          { id: "rn-ha-doble", n: "Hamburguesa doble carne", d: "Vegetales, ripio, queso, jamón, huevo de codorniz.", p: 23000 },
          { id: "rn-ha-sparta", n: "Hamburguesa sparta", d: "Carne artesanal de res, tocineta, queso, chorizo, ripio, vegetales, huevo de codorniz.", p: 23000 },
          { id: "rn-ha-criolla", n: "Hamburguesa criolla", d: "Carne artesanal de res, maíz tierno, huevo frito, tocineta, queso, vegetales, ripio, huevo de codorniz.", p: 20000 },
          { id: "rn-ha-mexicana", n: "Hamburguesa mexicana", d: "Carne artesanal de res, queso, tocineta, ripio, vegetales, jalapeños, huevo de codorniz.", p: 20000 },
          { id: "rn-ha-mixta", n: "Hamburguesa mixta", d: "Carne artesanal de res, pechuga, queso, tocineta, ripio, vegetales, huevo de codorniz.", p: 20000 },
          { id: "rn-ha-hawaiana", n: "Hamburguesa hawaiana", d: "Carne artesanal de res, tocineta, ripio, vegetales, piña melada, huevo de codorniz.", p: 20000 },
          { id: "rn-ha-monster", n: "Hamburguesa monster", d: "Carne artesanal de res, carne desmechada, pechuga, chorizo, tocineta, vegetales, maíz tierno, ripio, huevo de codorniz.", p: 30000 },
        ],
      },
      {
        sec: "Carnes",
        items: [
          { id: "rn-ca-lomo-cerdo", n: "Lomo cerdo", d: "Papa francesa, lechuga, tomate, huevo de codorniz.", p: 35000 },
          { id: "rn-ca-picadas", n: "Picadas", d: "Carne de cerdo, pechuga, chorizo, costilla ahumada, papa francesa, maíz tierno, lechuga, tomate, huevo de codorniz.", p: 35000 },
          { id: "rn-ca-costilla", n: "Costilla ahumada", d: "Papa francesa, lechuga, tomate, queso, maíz tierno, huevo de codorniz.", p: 30000 },
          { id: "rn-ca-chorizo-brisa", n: "Chorizo brisa", d: "Papa francesa, lechuga, tomate.", p: 12000 },
          { id: "rn-ca-pincho-cerdo", n: "Pincho de cerdo", d: "Papa francesa, lechuga, tomate, huevo de codorniz.", p: 20000 },
          { id: "rn-ca-pechuga-plancha", n: "Pechuga a la plancha", d: "Papa francesa, lechuga, tomate, huevo de codorniz.", p: 30000 },
          { id: "rn-ca-pechuga-gratinada", n: "Pechuga gratinada", d: "Papa francesa, lechuga, tomate, queso gratinado, huevo de codorniz.", p: 35000 },
          { id: "rn-ca-pechuga-hawaiana", n: "Pechuga hawaiana", d: "Papa francesa, lechuga, tomate, piña melada, huevo de codorniz.", p: 35000 },
          { id: "rn-ca-alita-rellena", n: "Alita rellena", d: "Papa a la francesa, lechuga, tomate, maíz tierno, queso, huevo de codorniz.", p: 20000 },
        ],
      },
      {
        sec: "Patacones",
        items: [
          { id: "rn-pa-con-todo", n: "Patacón con todo", d: "Carne, pollo desmechado, queso, chorizo, chicharrón, maíz tierno, huevo de codorniz.", p: 30000 },
          { id: "rn-pa-paisa", n: "Patacón paisa", d: "Carne, pollo desmechado, chicharrón, chorizo, costilla ahumada, maíz tierno, maduro, queso, huevo de codorniz.", p: 35000 },
          { id: "rn-pa-carne-desmechada", n: "Patacón carne desmechada", d: "Chorizo, maíz tierno, queso, huevo de codorniz.", p: 25000 },
          { id: "rn-pa-maduro-relleno", n: "Maduro relleno", d: "Carne, pollo desmechado, maíz tierno, chicharrón, huevo de codorniz.", p: 18000 },
          { id: "rn-pa-maduro-queso", n: "Maduro con queso y mantequilla", d: "Maduro con queso y mantequilla.", p: 8000 },
        ],
      },
      {
        sec: "Mazorcadas",
        items: [
          { id: "rn-ma-tradicional", n: "Mazorcada tradicional", d: "Carne, pollo desmechado, papa francesa, maíz tierno, queso, chicharrón, chorizo, ripio, huevo de codorniz.", p: 30000 },
          { id: "rn-ma-especial", n: "Mazorcada especial", d: "Carne de cerdo, pechuga, chorizo, queso, maíz tierno, papa francesa, huevo de codorniz.", p: 35000 },
        ],
      },
      {
        sec: "Caldo",
        items: [
          { id: "rn-cal-costilla", n: "Caldo de costilla", d: "Arroz, arepa, limonada.", p: 10000 },
          { id: "rn-cal-menudencia", n: "Caldo de menudencia", d: "Arroz, arepa, limonada.", p: 10000 },
          { id: "rn-cal-gallina", n: "Caldo de gallina", d: "Arroz, arepa, presa, limonada.", p: 20000 },
        ],
      },
      {
        sec: "Otros",
        items: [
          { id: "rn-ot-choriburro", n: "Choriburro", d: "Carne, pollo desmechado, maíz tierno, chorizo, chicharrón, queso, huevo de codorniz.", p: 25000 },
          { id: "rn-ot-burrito", n: "Burrito", d: "Carne, pollo desmechado, jamón, maíz tierno, queso, chicharrón, huevo de codorniz.", p: 20000 },
        ],
      },
      {
        sec: "Calentados",
        items: [
          { id: "rn-ce-huevo", n: "Calentado con huevo", d: "Arepa + limonada.", p: 12000 },
          { id: "rn-ce-chorizo", n: "Calentado con chorizo", d: "Arepa + limonada.", p: 16000 },
          { id: "rn-ce-cerdo", n: "Calentado con carne de cerdo", d: "Arepa + limonada.", p: 18000 },
        ],
      },
      {
        sec: "Bebidas",
        items: [
          { id: "rn-be-limonada", n: "Limonada", d: "Limonada natural.", p: 5000 },
          { id: "rn-be-jugos", n: "Jugos naturales", d: "Varios sabores.", p: 5000 },
          { id: "rn-be-cerezada", n: "Cerezada", d: "Bebida de cereza.", p: 6000 },
          { id: "rn-be-milo", n: "Milo", d: "Vaso de Milo.", p: 5000 },
          { id: "rn-be-coca", n: "Coca Cola", d: "Gaseosa.", p: 5000 },
          { id: "rn-be-hit", n: "Jugo Hit", d: "Jugo Hit.", p: 4000 },
        ],
      },
    ],
  },

  {
    id: "donatello",
    nombre: "Donatello",
    cat: "Pizza",
    tiempo: "35-50 min",
    abierto: true,
    color: "#7c3aed",
    desc: "Pizzas, hamburguesas, perros, platos especiales y mucho más.",
    logo: "",
    carta: [
      {
        sec: "Hamburguesas",
        items: [
          { id: "do-ha-clasica", foto: "assets/donatello/burguer-clasica.webp", n: "Clásica", d: "150g de carne de res, queso, jamón, vegetales, ripio.", p: 16000 },
          { id: "do-ha-doble", foto: "assets/donatello/burguer-doble-carne.webp", n: "Doble carne", d: "150g de carne de res o pechuga, queso, jamón, vegetales, ripio.", p: 21000 },
          { id: "do-ha-criolla", n: "Criolla", d: "150g de carne de res, huevo frito, jamón, queso, vegetales, ripio.", p: 20000 },
          { id: "do-ha-especial", foto: "assets/donatello/burguer-especial.webp", n: "Especial", d: "150g de carne de res, chorizo, tocineta, jamón, queso, vegetales, ripio.", p: 21000 },
          { id: "do-ha-mexicana", n: "Mexicana", d: "150g de carne de res, ají, jalapeños, jamón, queso, vegetales, ripio.", p: 17000 },
          { id: "do-ha-hawaiana", foto: "assets/donatello/burguer-hawaiana.webp", n: "Hawaiana", d: "150g de carne de res, piña, jamón, queso, vegetales, ripio.", p: 17000 },
          { id: "do-ha-marinera", foto: "assets/donatello/burguer-marinera.webp", n: "Marinera", d: "150g de carne de res, tocineta, camarones, queso, jamón, vegetales, ripio.", p: 32000 },
        ],
      },
      {
        sec: "Super Combos",
        items: [
          { id: "do-co-pizza-infantil", n: "Combo de pizza infantil", d: "Pizza mini-hit mini-nucita.", p: 13000 },
          { id: "do-co-hamburguesa-infantil", n: "Combo hamburguesa infantil", d: "Hamburguesa mini-hit mini-nucita.", p: 13000 },
          { id: "do-co-mini-hamburguesas", n: "Combo mini hamburguesas", d: "6 mini hamburguesas.", p: 55000 },
          { id: "do-co-mini-mixto", n: "Combo mini mixto", d: "3 hamburguesas mini, 3 perros mini.", p: 55000 },
        ],
      },
      {
        sec: "Perros Calientes",
        items: [
          { id: "do-pe-americano", n: "Americano", d: "Pan artesanal, salchicha americana, cebolla caramelizada, ripio, queso.", p: 14000 },
          { id: "do-pe-especial", n: "Especial", d: "Pan artesanal, salchicha americana, tocineta, cebolla caramelizada, ripio, queso.", p: 16000 },
          { id: "do-pe-hawaiano", n: "Hawaiano", d: "Pan artesanal, salchicha americana, piña, cebolla caramelizada, ripio, queso.", p: 16000 },
          { id: "do-pe-infiel", n: "Infiel", d: "Carne al barril en trozos, costilla ahumada, salchicha ranchera, pechuga, queso, cebolla caramelizada, ripio.", p: 20000 },
        ],
      },
      {
        sec: "Mazorcadas",
        items: [
          { id: "do-ma-pollo", n: "Pollo", d: "Pollo desmechado, maíz tierno, ripio, papa a la francesa, chorizo brisa, queso.", p: 25000 },
          { id: "do-ma-de-la-casa", n: "De la casa", d: "Carne al barril, costilla ahumada, pechuga, chorizo brisa, maíz tierno, papa a la francesa, ripio, queso.", p: 30000 },
        ],
      },
      {
        sec: "Alitas BBQ",
        items: [
          { id: "do-al-3", foto: "assets/donatello/alitas.webp", n: "3 alitas", d: "Acompañadas de papa a la francesa.", p: 20000 },
          { id: "do-al-6", foto: "assets/donatello/alitas.webp", n: "6 alitas", d: "Acompañadas de papa a la francesa.", p: 30000 },
          { id: "do-al-10", foto: "assets/donatello/alitas.webp", n: "10 alitas", d: "Acompañadas de papa a la francesa.", p: 45000 },
        ],
      },
      {
        sec: "Burritos",
        items: [
          { id: "do-bu-pollo", n: "Pollo", d: "Pollo desmechado, maíz tierno, tocineta, cebolla caramelizada, ripio, queso.", p: 22000 },
          { id: "do-bu-mixto", n: "Mixto", d: "Pollo desmechado, carne, maíz tierno, cebolla caramelizada, queso, ripio, tocineta.", p: 22000 },
          { id: "do-bu-donatello", n: "Donatello", d: "Carne al barril en trozos, costilla ahumada, pechuga, salchicha ranchera, cebolla caramelizada, ripio, tocineta.", p: 30000 },
        ],
      },
      {
        sec: "Salchipapas",
        items: [
          { id: "do-sa-sencilla", n: "Sencilla", d: "Papa a la francesa, salchicha ranchera, queso.", p: 15000 },
          { id: "do-sa-especial", foto: "assets/donatello/salchipapa-especial.webp", n: "Especial", d: "Papa a la francesa, salchicha ranchera, tocineta, queso.", p: 18000 },
          { id: "do-sa-salchiduo", foto: "assets/donatello/salchi-duo.webp", n: "Salchidúo", d: "Papa a la francesa, salchicha ranchera, lechuga, ripio, carne de cerdo al barril, pollo en trozos, costilla ahumada, pollo desmechado, queso, maíz tierno.", p: 44000 },
          { id: "do-sa-salchicucharable", n: "Salchi-cucharable", d: "A base de papa criolla, salchicha caramelizada, queso, huevo codorniz.", p: 13000 },
        ],
      },
      {
        sec: "Choripapas",
        items: [
          { id: "do-chp-sencilla", n: "Sencilla", d: "Papa a la francesa, chorizo brisa, queso.", p: 15000 },
          { id: "do-chp-especial", n: "Especial", d: "Papa a la francesa, chorizo brisa, tocineta, queso.", p: 18000 },
        ],
      },
      {
        sec: "Pizzas Personales (porción en triángulo)",
        items: [
          { id: "do-pzp-donatello", n: "Donatello", d: "Trozos de costilla ahumada, res, pollo, queso.", p: 13000 },
          { id: "do-pzp-hawaiana", n: "Hawaiana", d: "Piña, jamón, queso.", p: 11000 },
          { id: "do-pzp-criolla", n: "Criolla", d: "Res, pollo, maíz tierno, queso.", p: 13000 },
          { id: "do-pzp-mexicana", n: "Mexicana", d: "Res, pollo, ají, jalapeño, picadillo, queso.", p: 13000 },
          { id: "do-pzp-pollo-champ", n: "Pollo con champiñones", d: "Pollo, champiñones, queso.", p: 13000 },
          { id: "do-pzp-tres-carnes", n: "Tres carnes", d: "Res, pollo, chorizo brisa, queso.", p: 13000 },
          { id: "do-pzp-ranchera", n: "Ranchera", d: "Res, pollo, salchicha ranchera, queso.", p: 13000 },
          { id: "do-pzp-cevichera", n: "Cevichera", d: "Pollo, res, camarones, picadillo, queso.", p: 19000 },
          { id: "do-pzp-campesina", n: "Campesina", d: "Res, pollo, maíz tierno, maduritos, queso.", p: 13000 },
          { id: "do-pzp-especial", n: "Especial", d: "Pollo, tocineta y queso.", p: 13000 },
          { id: "do-pzp-hawaiana2", n: "Hawaiana (4 porciones 20x20cm)", d: "4 porciones 20x20cm.", p: 13000 },
          { id: "do-pzp-mixta", n: "Mixta (4 porciones 20x20cm)", d: "Mitad hawaiana, mitad carne.", p: 13000 },
        ],
      },
      {
        sec: "Pizzas Familiares",
        items: [
          { id: "do-pzf-hawaiana6", n: "Hawaiana 6 porciones 30x30cm", d: "Pizza familiar.", p: 35000 },
          { id: "do-pzf-mixta6", foto: "assets/donatello/pizza-familiar-mixta-6.webp", n: "Mixta 6 porciones 30x30cm", d: "Mitad hawaiana, mitad carne.", p: 40000 },
          { id: "do-pzf-hawaiana8", n: "Hawaiana 8 porciones 40x40cm", d: "Pizza familiar.", p: 50000 },
          { id: "do-pzf-mixta8", n: "Mixta 8 porciones 40x40cm", d: "Mitad hawaiana, mitad carne.", p: 55000 },
        ],
      },
      {
        sec: "Platos Especiales",
        items: [
          { id: "do-pe-pechuga-plancha", n: "Pechuga a la plancha", d: "Papa a la francesa, lechuga, tomate.", p: 30000 },
          { id: "do-pe-pechuga-gratinada", n: "Pechuga gratinada", d: "Papa a la francesa, lechuga, tomate.", p: 35000 },
          { id: "do-pe-pechuga-hawaiana", n: "Pechuga hawaiana", d: "Piña, jamón, queso, papa a la francesa, lechuga, tomate.", p: 35000 },
          { id: "do-pe-pechuga-marinera", n: "Pechuga marinera", d: "Papa a la francesa, lechuga, tomate, camarones.", p: 45000 },
          { id: "do-pe-costilla-ahumada", n: "Costilla ahumada", d: "Papa a la francesa, lechuga, tomate.", p: 35000 },
          { id: "do-pe-lomo-cerdo", foto: "assets/donatello/lomo-de-cerdo.webp", n: "Lomo de cerdo al barril", d: "Papa a la francesa, lechuga, tomate.", p: 35000 },
          { id: "do-pe-picadas", n: "Picadas carne asada al barril", d: "Carne de cerdo al barril, pechuga, costilla ahumada, chorizo brisa, papa a la francesa, platanitos.", p: 35000 },
          { id: "do-pe-patacon-mixto", n: "Patacón mixto", d: "Carne de cerdo, pechuga, chorizo brisa, costilla ahumada, lechuga, maíz tierno, queso.", p: 30000 },
          { id: "do-pe-patacon-pollo", n: "Patacón con pollo", d: "Pollo desmechado, maíz tierno, ripio, lechuga, queso.", p: 25000 },
          { id: "do-pe-chorizo-brisa", n: "Chorizo brisa", d: "Papa a la francesa gratinada con maíz tierno, lechuga, tomate.", p: 16000 },
          { id: "do-pe-ceviche-camaron", foto: "assets/donatello/ceviche-camaron.webp", n: "Ceviche de camarón", d: "Acompañado de platanitos.", p: 30000 },
        ],
      },
      {
        sec: "Lasañas de Pasta",
        items: [
          { id: "do-la-ranchera", n: "Ranchera", d: "Res, pollo, salchicha ranchera, queso.", p: 25000 },
          { id: "do-la-marinera", n: "Marinera", d: "Res, pollo, camarones, queso.", p: 35000 },
          { id: "do-la-pollo-champ", n: "Pollo con champiñones", d: "Pollo, champiñones, queso.", p: 25000 },
          { id: "do-la-mixta", foto: "assets/donatello/lasana-mixta.webp", n: "Mixta", d: "Res, pollo, queso.", p: 25000 },
        ],
      },
      {
        sec: "Arepas Rellenas",
        items: [
          { id: "do-ar-mixta", n: "Mixta", d: "Carne de res y pollo desmechado, jamón, queso, chicharrón, huevo de codorniz.", p: 14000 },
          { id: "do-ar-ranchera", n: "Ranchera", d: "Carne de res y pollo desmechado, jamón, queso, chicharrón, huevo de codorniz, salchicha ranchera.", p: 16000 },
          { id: "do-ar-al-barril", n: "Al barril", d: "Carne de cerdo al barril, costilla ahumada, pechuga, salchicha ranchera, pollo, jamón, queso, huevo de codorniz.", p: 20000 },
        ],
      },
      {
        sec: "Bebidas",
        items: [
          { id: "do-be-michelada", foto: "assets/donatello/michelada-maracuya.webp", n: "Michelada con ginger", d: "Mango biche, maracuyá, cereza, maracumango, tropical.", p: 14000 },
          { id: "do-be-limonada-casa", n: "Limonada de la casa", d: "Jarra. Vaso $4.000 / jarra 1lt $7.000 / jarra 2lt $10.000.", p: 5000 },
          { id: "do-be-cerezada", foto: "assets/donatello/limonada-cerezada.webp", n: "Cerezada", d: "Bebida de cereza.", p: 13000 },
          { id: "do-be-coco", n: "Coco", d: "Bebida de coco.", p: 13000 },
          { id: "do-be-hierbabuena", n: "Hierbabuena", d: "Bebida de hierbabuena.", p: 13000 },
          { id: "do-be-citrica", n: "Cítrica", d: "Bebida cítrica.", p: 7000 },
          { id: "do-be-granizado-agua", n: "Granizado / Jugo en agua", d: "Café, fresa, mango, maracuyá, mora, guanábana, lulo.", p: 12000 },
          { id: "do-be-milo-frio", foto: "assets/donatello/milo-frio.webp", n: "Milo frío", d: "Vaso de Milo frío.", p: 11000 },
          { id: "do-be-coca-personal", n: "Coca Cola personal", d: "Gaseosa personal.", p: 5000 },
          { id: "do-be-coca-15", n: "Coca Cola 1.5", d: "Para compartir.", p: 10000 },
          { id: "do-be-hit", n: "Jugo Hit", d: "Jugo Hit.", p: 3000 },
          { id: "do-be-bretania", n: "Bretaña", d: "Bebida Bretaña.", p: 5000 },
          { id: "do-be-agua", n: "Agua personal", d: "Botella de agua.", p: 3000 },
        ],
      },
    ],
  },

  {
    id: "delicias-de-wily",
    nombre: "Las Delicias de Wily",
    cat: "Comida rápida y pescados",
    tiempo: "30-45 min",
    abierto: true,
    color: "#0ea5e9",
    desc: "Comidas rápidas, mariscos y pescados. Hamburguesas, perros, arroces especiales y pescado fresco.",
    logo: "",
    carta: [
      {
        sec: "Hamburguesas",
        items: [
          { id: "wi-ham-sencilla", n: "Hamburguesa Sencilla", d: "Carne, vegetales, queso, jamón, ripio (pan o plátano).", p: 12000 },
          { id: "wi-ham-doble", n: "Doble Carne", d: "2 carnes, vegetales, queso, jamón, ripio (pan o plátano).", p: 15000 },
          { id: "wi-ham-xl", n: "Burguer XL", d: "3 carnes, vegetales, queso, jamón, ripio (pan o plátano).", p: 19000 },
          { id: "wi-ham-campesina", n: "Hamburguesa Campesina", d: "3 carnes, vegetales, queso, jamón, huevo frito, ripio (pan o plátano).", p: 25000 },
          { id: "wi-ham-vegetariana", n: "Hamburguesa Vegetariana", d: "Carne de lentejas, vegetales, queso, jamón, huevo, ripio (pan o plátano).", p: 17000 },
          { id: "wi-ham-ranchera", n: "Hamburguesa Ranchera", d: "2 carnes, vegetales, maíz, queso, jamón, tocineta, chorizo, ripio.", p: 20000 },
          { id: "wi-ham-hawaiana", n: "Hamburguesa Hawaiana", d: "2 carnes, vegetales, queso, jamón, piña, ripio (pan o plátano).", p: 20000 },
          { id: "wi-ham-camaron", n: "Hamburguesa con Camarón", d: "2 carnes, vegetales, queso, jamón, camarones, ripio (pan o plátano).", p: 30000 },
        ],
      },
      {
        sec: "Perros Calientes",
        items: [
          { id: "wi-pe-sencillo", n: "Sencillo", d: "Carnes, vegetales, queso, papa a la francesa.", p: 12000 },
          { id: "wi-pe-super", n: "Súper Perro", d: "Queso, pan, chorizo, tocineta, maíz, ripio.", p: 17000 },
          { id: "wi-pe-hawaiano", n: "Hawaiano", d: "Pan, salchicha, queso, jamón, ripio, piña.", p: 15000 },
        ],
      },
      {
        sec: "Burrito",
        items: [
          { id: "wi-bu-sencillo", n: "Sencillo", d: "Carnes, vegetales, queso y papa a la francesa.", p: 15000 },
        ],
      },
      {
        sec: "Comidas Rápidas",
        items: [
          { id: "wi-cr-alitas-bbq", n: "Alitas BBQ", d: "", p: 15000 },
          { id: "wi-cr-alitas-rellenas", n: "Alitas Rellenas", d: "", p: 20000 },
          { id: "wi-cr-patacon", n: "Patacón con Todo", d: "", p: 25000 },
          { id: "wi-cr-mazorcada", n: "Mazorcada", d: "", p: 25000 },
          { id: "wi-cr-picada-carne", n: "Picada de Carne", d: "", p: 30000 },
        ],
      },
      {
        sec: "Salchipapas",
        items: [
          { id: "wi-sp-sencilla", n: "Sencilla", d: "Queso, salchicha, papa a la francesa.", p: 12000 },
          { id: "wi-sp-salchipollo", n: "Salchipollo", d: "Queso, salchicha, huevo de codorniz, maíz, papa francesa.", p: 17000 },
          { id: "wi-sp-choripollo", n: "Choripollo", d: "Queso, chorizo, pollo, maíz, papa a la francesa.", p: 17000 },
          { id: "wi-sp-choripapa", n: "Choripapa", d: "Queso, chorizo y papa a la francesa.", p: 13000 },
        ],
      },
      {
        sec: "Arroz Especial",
        items: [
          { id: "wi-ar-chino", n: "Arroz Chino", d: "", p: 20000 },
          { id: "wi-ar-paisa", n: "Arroz Paisa", d: "", p: 20000 },
          { id: "wi-ar-camarones", n: "Arroz con Camarones", d: "Pequeño $40.000 / grande $60.000.", p: 40000 },
          { id: "wi-ar-pollo-parrilla", n: "Arroz Pollo Estilo Parrilla", d: "", p: 25000 },
        ],
      },
      {
        sec: "Mariscos",
        items: [
          { id: "wi-ma-ceviche-copa", n: "Ceviche de Camarón en Copa", d: "", p: 40000 },
          { id: "wi-ma-coctel", n: "Coctel de Camarón", d: "", p: 40000 },
          { id: "wi-ma-patacon-camaron", n: "Patacón con Camarón", d: "", p: 40000 },
          { id: "wi-ma-camaron-apanado", n: "Camarón Apanado", d: "", p: 45000 },
          { id: "wi-ma-camaron-ajillo", n: "Camarón al Ajillo", d: "", p: 40000 },
          { id: "wi-ma-cazuela", n: "Cazuela de Mariscos", d: "", p: 40000 },
        ],
      },
      {
        sec: "Pescado",
        items: [
          { id: "wi-pz-salmon", n: "Salmón", d: "", p: 40000 },
          { id: "wi-pz-salmon-marinero", n: "Salmón Marinero", d: "", p: 60000 },
          { id: "wi-pz-salmon-ajillo", n: "Salmón al Ajillo", d: "", p: 50000 },
          { id: "wi-pz-trucha", n: "Trucha", d: "", p: 40000 },
          { id: "wi-pz-trucha-marinera", n: "Trucha Marinera", d: "", p: 60000 },
          { id: "wi-pz-trucha-ajillo", n: "Trucha al Ajillo", d: "", p: 50000 },
          { id: "wi-pz-milanesa", n: "Milanesa de Pescado", d: "", p: 40000 },
          { id: "wi-pz-mojarra-ahumada", n: "Mojarra Ahumada", d: "", p: 40000 },
          { id: "wi-pz-mojarra-frita", n: "Mojarra Frita", d: "", p: 30000 },
          { id: "wi-pz-mojarra-marinera", n: "Mojarra Marinera", d: "", p: 50000 },
          { id: "wi-pz-cachama-ahumada", n: "Cachama Ahumada", d: "", p: 30000 },
          { id: "wi-pz-bagre-criolla", n: "Bagre en Salsa Criolla", d: "", p: 40000 },
        ],
      },
      {
        sec: "Adiciones",
        items: [
          { id: "wi-ad-papas", n: "Porción de Papas a la Francesa", d: "", p: 7000 },
          { id: "wi-ad-codorniz", n: "Porción de Huevos de Codorniz", d: "", p: 7000 },
          { id: "wi-ad-patacon", n: "Porción de Patacón", d: "", p: 7000 },
          { id: "wi-ad-yuca", n: "Porción de Yuca", d: "", p: 7000 },
          { id: "wi-ad-ensalada", n: "Porción de Ensalada", d: "", p: 7000 },
        ],
      },
      {
        sec: "Bebidas",
        items: [
          { id: "wi-be-limonada-personal", n: "Limonada Personal", d: "", p: 5000 },
          { id: "wi-be-limonada-coco", n: "Limonada de Coco", d: "", p: 13000 },
          { id: "wi-be-cerezada", n: "Cerezada", d: "", p: 8000 },
          { id: "wi-be-jugo-agua", n: "Jugos Naturales en Agua", d: "", p: 5000 },
          { id: "wi-be-jugo-leche", n: "Jugos Naturales en Leche", d: "", p: 7000 },
        ],
      },
    ],
  },

  {
    id: "cakes-and-coffee",
    nombre: "Cakes and Coffee",
    cat: "Café y Panadería",
    tiempo: "30-45 min",
    abierto: true,
    color: "#7c3f1d",
    desc: "Café de especialidad, repostería, sándwiches gourmet, smoothies, helados y bebidas de temporada.",
    logo: "",
    carta: [
      {
        sec: "Entradas",
        items: [
          { id: "cc-ent-brushettas", n: "Brushettas x6 und", d: "Montaditos en pan artesano, queso, pollo y salsa a elección.", p: 15000 },
          { id: "cc-ent-choricitos", n: "Choricitos endiablados", d: "Chorizo en salsa agridulce picante con croquetas de yuca.", p: 20000 },
          { id: "cc-ent-patacones", n: "Patacones con hogao", d: "Tostones de plátano con hogao y queso doble crema.", p: 12000 },
          { id: "cc-ent-salchipapa", n: "Salchipapa sencilla", d: "Papas a la francesa, salchicha, queso derretido, huevo, salsas.", p: 25000 },
        ],
      },
      {
        sec: "Sándwichs",
        items: [
          { id: "cc-sa-sencillo", n: "Sencillo", d: "Pan, jamón, queso, salsa de maíz y salsa de piña.", p: 6000 },
          { id: "cc-sa-emparedado", n: "Emparedado", d: "Pan, lechuga, tomate, doble jamón, queso, salsas.", p: 9000 },
          { id: "cc-sa-gratinado", n: "Gratinado", d: "2 pisos, jamón, queso, salsa de la casa, piña y queso gratinado.", p: 14000 },
        ],
      },
      {
        sec: "Sándwich cubano",
        items: [
          { id: "cc-cu-criollo", n: "Criollo", d: "Pan francés, lechuga, tomate, carne desmechada, chorizo, maduro, queso, papitas.", p: 30000 },
          { id: "cc-cu-roastbeef", n: "Roast beef", d: "Pan francés, lechuga, tomate, res y cerdo, queso crema, pimentón, papitas.", p: 30000 },
          { id: "cc-cu-pollo-crunchy", n: "Pollo crunchy", d: "Pan francés, lechuga, tomate, pechuga apanada, queso, papitas.", p: 30000 },
          { id: "cc-cu-panini", n: "Panini de pollo y pimentón caramelizado", d: "Pan brioche, pollo desmechado, jamón, queso, pimientos, papitas.", p: 28000 },
        ],
      },
      {
        sec: "Comidas",
        items: [
          { id: "cc-co-patacon-mixto", n: "Patacón mixto", d: "Base de patacón con carne, pollo, maíz, jamón, queso y tocineta.", p: 25000 },
          { id: "cc-co-costilla-bbq", n: "Costilla BBQ", d: "300g costilla ahumada en salsa BBQ, ensalada y papas.", p: 38000 },
          { id: "cc-co-deditos", n: "Deditos de pollo", d: "Pechuga apanada en panko, papitas a la francesa y ensalada.", p: 25000 },
          { id: "cc-co-pechuga-grat", n: "Pechuga gratinada", d: "Pechuga a la plancha gratinada con jamón, queso, papas y ensalada.", p: 30000 },
          { id: "cc-co-ham-clasica", n: "Hamburguesa clásica", d: "Carne artesanal, jamón, doble queso, lechuga, tomate, salsas, papas.", p: 24000 },
          { id: "cc-co-ham-argentina", n: "Hamburguesa argentina", d: "Carne artesanal, chorizo, chimichurri, cebolla caramelizada, papas.", p: 26000 },
          { id: "cc-co-ham-casa", n: "Hamburguesa de la casa", d: "Roast beef, piña asada, tocineta, triple queso, salsas, papas.", p: 30000 },
        ],
      },
      {
        sec: "Plato de temporada",
        items: [
          { id: "cc-ts-lomo-cerdo", n: "Lomo de cerdo ahumado", d: "Lomo en salsa de vino tinto, puré de papa y ensalada.", p: 38000 },
        ],
      },
      {
        sec: "Cafés",
        items: [
          { id: "cc-cf-espresso-sencillo", n: "Espresso sencillo", d: "", p: 6000 },
          { id: "cc-cf-espresso-doble", n: "Espresso doble", d: "", p: 9000 },
          { id: "cc-cf-americano", n: "Americano", d: "", p: 6000 },
          { id: "cc-cf-con-leche", n: "Café con leche", d: "", p: 8000 },
          { id: "cc-cf-irlandes", n: "Irlandés/Francés", d: "", p: 10000 },
          { id: "cc-cf-carajillo", n: "Carajillo", d: "", p: 10000 },
          { id: "cc-cf-quesillo", n: "Café con quesillo", d: "", p: 10000 },
          { id: "cc-cf-campesino", n: "Café campesino", d: "", p: 8000 },
        ],
      },
      {
        sec: "Capuccinos",
        items: [
          { id: "cc-cap-tradicional", n: "Tradicional", d: "", p: 10000 },
          { id: "cc-cap-saborizado", n: "Canela/Macadamia/Vainilla", d: "", p: 12000 },
          { id: "cc-cap-mokaccino", n: "Mokaccino", d: "Café y chocolate.", p: 12000 },
          { id: "cc-cap-irlandes", n: "Irlandés", d: "Crema de whisky.", p: 15000 },
          { id: "cc-cap-frances", n: "Francés", d: "Ron.", p: 15000 },
          { id: "cc-cap-vienes", n: "Vienés", d: "Crema chantilly.", p: 15000 },
          { id: "cc-cap-latte-arequipe", n: "Latte con arequipe", d: "", p: 12000 },
        ],
      },
      {
        sec: "Aromáticas e infusiones",
        items: [
          { id: "cc-ar-frutos-rojos", n: "Frutos rojos", d: "", p: 9000 },
          { id: "cc-ar-frutos-verdes", n: "Frutos verdes", d: "", p: 9000 },
          { id: "cc-ar-pina-naranja", n: "Piña, naranja y limoncillo", d: "", p: 9000 },
          { id: "cc-ar-jamaica", n: "Flor de Jamaica", d: "", p: 9000 },
          { id: "cc-ar-manzana-canela", n: "Manzana-canela", d: "", p: 9000 },
          { id: "cc-ar-te-chai", n: "Té chai", d: "", p: 14000 },
        ],
      },
      {
        sec: "Tortas y postres",
        items: [
          { id: "cc-to-waffle-pandebono", n: "Waffle de pandebono", d: "Acompañado de salsa de bocadillo y dulce de leche.", p: 14000 },
          { id: "cc-to-tortas", n: "Chocolate/María Luisa/Maracuyá", d: "", p: 9000 },
          { id: "cc-to-tres-leches", n: "Tres leches", d: "", p: 10000 },
        ],
      },
      {
        sec: "Granizados",
        items: [
          { id: "cc-gr-frutales", n: "Mandarina/Naranja/Limón/Maracuyá/Mora", d: "", p: 12000 },
          { id: "cc-gr-cremosos", n: "Café/Milo/Brownie/Galleta/Frutos rojos/Coco/Vainilla", d: "", p: 14000 },
        ],
      },
      {
        sec: "Nevados (granizado + chantilly)",
        items: [
          { id: "cc-ne-cremosos", n: "Café/Milo/Brownie/Galleta/Frutos rojos/Coco/Vainilla/Caramelo", d: "", p: 16000 },
          { id: "cc-ne-macadamia", n: "Macadamia", d: "", p: 17000 },
          { id: "cc-ne-amor-perfecto", n: "Amor perfecto", d: "Granizado de café con crema de whisky.", p: 18000 },
        ],
      },
      {
        sec: "Limonadas",
        items: [
          { id: "cc-li-vino", n: "Limonada de vino", d: "", p: 14000 },
          { id: "cc-li-natural", n: "Natural", d: "", p: 6000 },
          { id: "cc-li-citricas", n: "Yerbabuena/Mandarina/Naranja", d: "", p: 10000 },
          { id: "cc-li-frutales", n: "Mango/Piña/Sandía", d: "", p: 12000 },
          { id: "cc-li-especiales", n: "Cítrica/Vino/Frutos rojos/Coco/Cerezada", d: "", p: 14000 },
        ],
      },
      {
        sec: "Jugos naturales",
        items: [
          { id: "cc-ju-agua", n: "En agua", d: "Maracuyá, fresa, mango, mora, piña, guanábana, sandía, uva, papaya.", p: 7000 },
          { id: "cc-ju-leche", n: "En leche (sorbetes)", d: "Maracuyá, fresa, mango, mora, guanábana, uva.", p: 9000 },
        ],
      },
      {
        sec: "Extractos",
        items: [
          { id: "cc-ex-mandarina", n: "Mandarina (sin hielo)", d: "", p: 14000 },
          { id: "cc-ex-naranja", n: "Naranja (sin hielo)", d: "", p: 14000 },
        ],
      },
      {
        sec: "Smoothies",
        items: [
          { id: "cc-sm-peachberry", n: "Peachberry", d: "Frutos rojos y durazno.", p: 14000 },
          { id: "cc-sm-sunset", n: "Sunset", d: "Coco, piña y durazno.", p: 14000 },
          { id: "cc-sm-paradise", n: "Paradise", d: "Piña, mandarina y mango.", p: 14000 },
          { id: "cc-sm-frutos-rojos", n: "Frutos rojos", d: "Fresa, mora, arándano y cereza.", p: 14000 },
        ],
      },
      {
        sec: "Malteadas",
        items: [
          { id: "cc-ma-todas", n: "Vainilla/Chocolate/Arequipe/Fresa/Café/Vainilla chips/Brownie", d: "", p: 16000 },
        ],
      },
      {
        sec: "Helados",
        items: [
          { id: "cc-he-payasito", n: "Payasito", d: "", p: 10000 },
          { id: "cc-he-ratoncito", n: "Ratoncito", d: "", p: 10000 },
          { id: "cc-he-pulpo", n: "Pulpo", d: "", p: 12000 },
          { id: "cc-he-yogurt", n: "Helado con yogurt", d: "", p: 14000 },
          { id: "cc-he-affogato", n: "Affogato", d: "", p: 14000 },
          { id: "cc-he-affogato-licor", n: "Affogato con licor", d: "", p: 16000 },
          { id: "cc-he-brownie", n: "Brownie con helado", d: "", p: 16000 },
          { id: "cc-he-casa", n: "Helado de la casa", d: "3 bolas de helado, fruta, chantilly, salsa de chocolate.", p: 18000 },
          { id: "cc-he-waffle", n: "Waffle con fruta y helado", d: "Kiwi, fresa, mango y uva.", p: 20000 },
        ],
      },
      {
        sec: "Otras bebidas frías",
        items: [
          { id: "cc-bf-milo", n: "Milo frío", d: "", p: 10000 },
          { id: "cc-bf-latte", n: "Latte frío", d: "", p: 15000 },
          { id: "cc-bf-te-chai", n: "Té chai frío", d: "", p: 16000 },
          { id: "cc-bf-soda", n: "Soda saborizada", d: "Tamarindo, cereza, mandarina, piña, sandía, maracuyá, otros.", p: 14000 },
          { id: "cc-bf-michelada", n: "Michelada Tropical", d: "Mango, manzana verde, fresa, uva, cerezas y gomitas.", p: 16000 },
        ],
      },
      {
        sec: "Bebidas de temporada",
        items: [
          { id: "cc-tp-golden-milk", n: "Golden Milk", d: "Leche dorada con cúrcuma, canela y un toque de miel.", p: 16500 },
          { id: "cc-tp-caramel-latte", n: "Caramel Latte", d: "Latte cremoso con caramelo artesanal.", p: 17000 },
          { id: "cc-tp-mango-matcha", n: "Mango Matcha Latte", d: "Mezcla tropical de mango con matcha y leche.", p: 17000 },
          { id: "cc-tp-tinto-verano", n: "Tinto de Verano", d: "Vino tinto con frutas cítricas y especias.", p: 18000 },
          { id: "cc-tp-soda-maracumango", n: "Soda de Maracumango", d: "Soda refrescante con maracuyá, mango y hierbabuena.", p: 16000 },
          { id: "cc-tp-pink-matcha", n: "Pink Matcha", d: "Matcha con un toque de fresa y espuma cremosa.", p: 16000 },
          { id: "cc-tp-mojito-fresa", n: "Mojito de Fresa", d: "Cóctel refrescante con ron, fresas, hierbabuena y limón.", p: 18000 },
        ],
      },
    ],
  },

  {
    id: "dulcessa",
    nombre: "Dulcessa Cafetería y Repostería",
    cat: "Cafetería",
    tiempo: "30-45 min",
    abierto: true,
    color: "#db2777",
    desc: "Cafetería y repostería: hamburguesas, sándwiches, obleas, helados, bebidas frías y calientes.",
    logo: "",
    carta: [
      {
        sec: "Hamburguesa de pan doble carne",
        items: [
          { id: "du-ham-casa", n: "De la casa", d: "Res, lechuga, tomate, cebolla, doble queso, jamón, pepinillos, salsa, papas.", p: 20000 },
        ],
      },
      {
        sec: "Sándwich",
        items: [
          { id: "du-sa-sencillo", n: "Sencillo", d: "Pan, queso, jamón, salsa piña, salsa dulce.", p: 5000 },
          { id: "du-sa-emparedado", n: "Emparedado", d: "Pan, queso, jamón, lechuga, tomate verde, salsa maíz y piña.", p: 8000 },
          { id: "du-sa-gratinado", n: "Gratinado de tres pisos", d: "Pan, queso, jamón, salsa dulce.", p: 11000 },
          { id: "du-sa-pollo", n: "Pollo", d: "Pan, pollo desmechado, queso, jamón, lechuga, tomate verde, salsa maíz.", p: 13000 },
        ],
      },
      {
        sec: "Perros calientes",
        items: [
          { id: "du-pe-sencillo", n: "Sencillo", d: "Salchicha, cebolla caramelizada, ripio, queso, salsa piña y maíz.", p: 12000 },
          { id: "du-pe-mixto", n: "Mixto", d: "Salchicha, pollo desmechado, carne res desmechada, ripio, queso, salsas.", p: 16000 },
        ],
      },
      {
        sec: "Burritos",
        items: [
          { id: "du-bu-mini-wraps", n: "Mini wraps", d: "Tortilla, queso, jamón, lechuga, tomate verde, salsa dulce.", p: 7000 },
          { id: "du-bu-pollo", n: "Pollo", d: "Pollo desmechado, queso, jamón, lechuga, tomate, salsa de la casa.", p: 18000 },
          { id: "du-bu-mixto", n: "Mixto", d: "Pollo y res desmechada, queso, jamón, lechuga, tomate, salsa de la casa.", p: 20000 },
          { id: "du-bu-carne", n: "Carne", d: "Carne de res desmechada, queso, jamón, lechuga, tomate, salsa de la casa.", p: 18000 },
          { id: "du-bu-ranchero", n: "Ranchero", d: "Lomo de res con verduras, chorizo, jamón, queso, maicitos, pico de gallo.", p: 25000 },
        ],
      },
      {
        sec: "Bebidas frías",
        items: [
          { id: "du-bf-maracuya-agua", n: "Maracuyá", d: "Jugo en agua.", p: 6000 },
          { id: "du-bf-mango-agua", n: "Mango", d: "Jugo en agua.", p: 6000 },
          { id: "du-bf-lulo-mora-agua", n: "Lulo / Mora", d: "Jugo en agua.", p: 6000 },
          { id: "du-bf-guanabana-agua", n: "Guanábana", d: "Jugo en agua.", p: 6000 },
          { id: "du-bf-fresa-agua", n: "Fresa", d: "Jugo en agua.", p: 6000 },
          { id: "du-bf-fresa-leche", n: "Fresa", d: "Jugo en leche.", p: 7000 },
          { id: "du-bf-mora-leche", n: "Mora", d: "Jugo en leche.", p: 7000 },
          { id: "du-bf-mango-leche", n: "Mango", d: "Jugo en leche.", p: 7000 },
          { id: "du-bf-guanabana-leche", n: "Guanábana", d: "Jugo en leche.", p: 7000 },
        ],
      },
      {
        sec: "Micheladas",
        items: [
          { id: "du-mi-frutos-rojos", n: "Frutos rojos", d: "Soda o Ginger.", p: 13000 },
          { id: "du-mi-cereza", n: "Cereza", d: "Soda o Ginger.", p: 13000 },
          { id: "du-mi-maracuya", n: "Maracuyá", d: "Soda o Ginger.", p: 13000 },
          { id: "du-mi-mango-viche", n: "Mango viche", d: "Soda o Ginger.", p: 13000 },
          { id: "du-mi-maracumango", n: "Maracumango", d: "Soda o Ginger.", p: 13000 },
          { id: "du-mi-lulo", n: "Lulo", d: "Soda o Ginger.", p: 13000 },
        ],
      },
      {
        sec: "Sodas italianas",
        items: [
          { id: "du-si-frutos-rojos", n: "Frutos rojos", d: "", p: 13000 },
          { id: "du-si-maracuya", n: "Maracuyá", d: "", p: 13000 },
          { id: "du-si-lulo", n: "Lulo", d: "", p: 13000 },
        ],
      },
      {
        sec: "Limonadas",
        items: [
          { id: "du-li-citrica", n: "Cítrica", d: "", p: 7000 },
          { id: "du-li-sandia", n: "Sandía", d: "", p: 7000 },
          { id: "du-li-cereza", n: "Cereza", d: "", p: 7000 },
          { id: "du-li-mango", n: "Mango", d: "", p: 7000 },
          { id: "du-li-coco", n: "Coco", d: "", p: 12000 },
        ],
      },
      {
        sec: "Otras bebidas",
        items: [
          { id: "du-ot-soda-escarchada", n: "Soda escarchada", d: "", p: 5000 },
          { id: "du-ot-ginger", n: "Ginger", d: "", p: 5000 },
          { id: "du-ot-cerveza-escarchada", n: "Cerveza escarchada", d: "", p: 7000 },
          { id: "du-ot-milo-frio", n: "Milo frío", d: "", p: 7000 },
        ],
      },
      {
        sec: "Granizados",
        items: [
          { id: "du-gr-naranja", n: "Naranja", d: "", p: 10000 },
          { id: "du-gr-mandarina", n: "Mandarina", d: "", p: 10000 },
          { id: "du-gr-mango", n: "Mango", d: "", p: 10000 },
          { id: "du-gr-maracumango", n: "Maracumango", d: "", p: 10000 },
          { id: "du-gr-guanabana", n: "Guanábana", d: "", p: 10000 },
          { id: "du-gr-sandia", n: "Sandía", d: "", p: 10000 },
          { id: "du-gr-fresa", n: "Fresa", d: "", p: 10000 },
          { id: "du-gr-maracuya", n: "Maracuyá", d: "", p: 10000 },
          { id: "du-gr-lulo", n: "Lulo", d: "", p: 10000 },
        ],
      },
      {
        sec: "Nevados",
        items: [
          { id: "du-ne-milo", n: "Milo", d: "", p: 13000 },
          { id: "du-ne-cafe", n: "Café", d: "", p: 13000 },
          { id: "du-ne-caramelo", n: "Caramelo", d: "", p: 13000 },
          { id: "du-ne-choco-frappe", n: "Choco frappe", d: "", p: 16000 },
        ],
      },
      {
        sec: "Bebidas calientes",
        items: [
          { id: "du-bc-milo", n: "Milo", d: "", p: 5000 },
          { id: "du-bc-cafe-negro", n: "Café negro", d: "", p: 1500 },
          { id: "du-bc-cafe-leche", n: "Café con leche", d: "", p: 2000 },
          { id: "du-bc-chocolate", n: "Chocolate caliente", d: "", p: 5000 },
          { id: "du-bc-capuchino", n: "Capuchino", d: "", p: 6000 },
          { id: "du-bc-americano", n: "Café americano", d: "", p: 5000 },
        ],
      },
      {
        sec: "Aromáticas frutales",
        items: [
          { id: "du-af-frutos-rojos", n: "Frutos rojos", d: "", p: 6000 },
          { id: "du-af-frutos-verdes", n: "Frutos verdes", d: "", p: 6000 },
          { id: "du-af-frutos-bosque", n: "Frutos del bosque", d: "", p: 6000 },
        ],
      },
      {
        sec: "Aromática tradicional",
        items: [
          { id: "du-at-toronjil", n: "Toronjil", d: "", p: 1500 },
          { id: "du-at-manzanilla", n: "Manzanilla", d: "", p: 1500 },
          { id: "du-at-hierbabuena", n: "Hierbabuena", d: "", p: 1500 },
          { id: "du-at-limoncillo", n: "Limoncillo", d: "", p: 1500 },
        ],
      },
      {
        sec: "Obleas",
        items: [
          { id: "du-ob-tradicional", n: "Tradicional", d: "Con arequipe.", p: 4000 },
          { id: "du-ob-noviazgo", n: "Noviazgo", d: "Con arequipe y queso.", p: 7000 },
          { id: "du-ob-frutal", n: "Obleas frutal", d: "Arequipe, queso, mango, fresa, chantilly.", p: 12000 },
          { id: "du-ob-choco", n: "Choco oblea", d: "Arequipe, queso, fresa, chantilly, chocolate.", p: 12000 },
          { id: "du-ob-amor-libre", n: "Amor libre", d: "Arequipe, queso, crema chantilly.", p: 9000 },
          { id: "du-ob-ensueno", n: "Ensueño", d: "Arequipe, queso, crema chantilly, mermelada de fresa.", p: 10000 },
        ],
      },
      {
        sec: "Helados",
        items: [
          { id: "du-he-atraccion", n: "Copa Atracción", d: "2 bolas de helado, fresa, Oreo, chantilly, chocolate.", p: 12000 },
          { id: "du-he-frutal", n: "Copa Frutal", d: "1 bola de helado, fresa, kiwi, mango, manzana, cereza, chantilly, galleta.", p: 15000 },
          { id: "du-he-ratoncito", n: "Ratoncito", d: "2 bolas de helado, Oreo, sprinkles.", p: 10000 },
          { id: "du-he-gusanito", n: "Gusanito", d: "3 bolas de helado, gomitas, barquillo, sprinkles.", p: 10000 },
          { id: "du-he-brownie", n: "Brownie con helado", d: "Brownie, helado, fresas, crema chantilly, chocolate.", p: 10000 },
          { id: "du-he-bola", n: "Bola de helado", d: "", p: 2000 },
        ],
      },
      {
        sec: "Bebidas embotelladas",
        items: [
          { id: "du-em-agua-300", n: "Agua Cristal 300 ml", d: "", p: 1000 },
          { id: "du-em-agua-600", n: "Agua Cristal 600 ml", d: "", p: 1500 },
          { id: "du-em-agua-1000", n: "Agua Cristal 1 L", d: "", p: 2500 },
          { id: "du-em-ginger-400", n: "Ginger 400 ml", d: "", p: 3000 },
          { id: "du-em-ginger-15", n: "Ginger 1.5 L", d: "", p: 5000 },
          { id: "du-em-postobon-15", n: "Gaseosa Postobón 1.5 L", d: "", p: 5000 },
          { id: "du-em-cocacola-500", n: "Coca-Cola 500 ml", d: "", p: 3500 },
          { id: "du-em-cocacola-15", n: "Coca-Cola 1.5 L", d: "", p: 7500 },
          { id: "du-em-pony", n: "Pony personal", d: "", p: 3000 },
          { id: "du-em-bretania", n: "Bretaña", d: "", p: 3000 },
          { id: "du-em-aguila", n: "Águila lata", d: "", p: 4700 },
          { id: "du-em-coronita", n: "Coronita", d: "", p: 4500 },
        ],
      },
    ],
  },

  {
    id: "antojo-house",
    nombre: "Antojo House",
    cat: "Comida rápida",
    tiempo: "30-45 min",
    abierto: true,
    color: "#ea580c",
    desc: "Comida rápida: tacos, hamburguesas, salchipapas, carnes, nachos y bebidas.",
    logo: "",
    carta: [
      {
        sec: "Entradas",
        items: [
          { id: "ah-ent-patacones", n: "Patacones con guacamole", d: "", p: 11000 },
          { id: "ah-ent-croquetas", n: "Croquetas de yuca con guacamole", d: "", p: 11000 },
          { id: "ah-ent-chorizo", n: "Chorizo con papa y aguacate", d: "", p: 11000 },
        ],
      },
      {
        sec: "Tacos",
        items: [
          { id: "ah-ta-antojo-house", n: "Antojo House", d: "Queso, aguacate, cebolla roja, carne, pollo, tocineta, queso fundido, cilantro.", p: 25000 },
          { id: "ah-ta-azteca", n: "Azteca", d: "Queso, carne desmechada, tocineta doble, guacamole, cebolla roja, cilantro.", p: 24000 },
          { id: "ah-ta-pollito", n: "Pollito consentido", d: "Queso, pollo desmechado, guacamole, queso crema, cebolla, cilantro.", p: 24000 },
          { id: "ah-ta-birria", n: "Birria house", d: "Queso fundido, birria de res cocinada, cebolla, cilantro, consomé.", p: 30000 },
          { id: "ah-ta-forajido", n: "Forajido", d: "Res picada, queso, jalapeños, trozos de aguacate, cebolla, cilantro.", p: 26000 },
        ],
      },
      {
        sec: "Hamburguesas",
        items: [
          { id: "ah-ha-volcan", n: "Volcán burger", d: "Doble carne, doble queso, cebolla o pepino caramelizado, jamón, choriza, lechuga, tomate y queso gratinado.", p: 31000 },
          { id: "ah-ha-monster", n: "Antojo monster", d: "200 g de carne, carne desmechada, queso, tocineta, aguacate, jamón, pico de gallo, cebolla o pepino, tomate, lechuga, salsa de la casa.", p: 34000 },
          { id: "ah-ha-jalapeno", n: "Jalapeño picosa", d: "150 g de carne, queso, cebolla o pepino caramelizado, jamón, tocineta, jalapeños, pimentón salteado, lechuga, tomate, salsa de la casa y papas a la francesa.", p: 27000 },
          { id: "ah-ha-clasica", n: "House clásica", d: "130 g de carne, queso, cebolla o pepino caramelizado, jamón, lechuga, tomate y salsa de la casa.", p: 17000 },
          { id: "ah-ha-mini", n: "Mini clásica", d: "75 g de carne, queso, cebolla o pepino caramelizado, jamón, lechuga y tomate.", p: 10000 },
          { id: "ah-ha-triple", n: "Triple antojo", d: "Doble carne, doble queso, carne desmechada, cebolla o pepino caramelizado, jamón, tocineta, lechuga, tomate, queso gratinado y salsa de la casa.", p: 36000 },
        ],
      },
      {
        sec: "Salchipapas",
        items: [
          { id: "ah-sa-triple", n: "Triple", d: "Papa a la francesa, chorizo, butifarra, ranchera, guacamole y huevo de codorniz.", p: 25000 },
          { id: "ah-sa-poderosa", n: "La poderosa", d: "Papa a la francesa, salchicha, carne desmechada, maíz tierno, tocineta y huevo de codorniz.", p: 28000 },
          { id: "ah-sa-clasica", n: "Clásica", d: "Papa a la francesa, salchicha, tocineta, huevo de codorniz y queso.", p: 20000 },
        ],
      },
      {
        sec: "Otros",
        items: [
          { id: "ah-ot-nuggets", n: "Nuggets de pollo", d: "Papa a la francesa, nuggets y monedas de plátano.", p: 20000 },
          { id: "ah-ot-mega-nachos", n: "Mega nachos Antojo H", d: "Nachos, carne desmechada, tocineta, frijoles con chile y carne, pico de gallo, guacamole y trozos de aguacate.", p: 38000 },
          { id: "ah-ot-ceviche", n: "Ceviche de camarones", d: "", p: 30000 },
          { id: "ah-ot-ceviche-mango", n: "Ceviche de camarones con mango", d: "", p: 35000 },
          { id: "ah-ot-patacon-forajido", n: "Patacón forajido", d: "Carne y pollo desmechado, queso, ranchera, jalapeños, aguacate, papa a la francesa.", p: 27000 },
          { id: "ah-ot-sandwich", n: "Sándwich consentido", d: "Pollo desmechado, tocineta doble, queso, lechuga, tomate.", p: 15000 },
        ],
      },
      {
        sec: "Carnes",
        items: [
          { id: "ah-ca-punta-anca", n: "Punta de anca", d: "Papa a la francesa, patacones, aguacate y chimichurri.", p: 0 },
          { id: "ah-ca-churrasco", n: "Churrasco", d: "Papa a la francesa, patacones, aguacate y chimichurri.", p: 0 },
          { id: "ah-ca-pechuga-plancha", n: "Pechuga a la plancha", d: "Papa a la francesa, patacones, aguacate.", p: 0 },
          { id: "ah-ca-pechuga-gratinada", n: "Pechuga gratinada", d: "Papa a la francesa, patacones, aguacate.", p: 0 },
          { id: "ah-ca-pechuga-suprema", n: "Pechuga suprema", d: "Champiñones y jalapeños, papa a la francesa, patacones y aguacate.", p: 0 },
        ],
      },
      {
        sec: "Jugos",
        items: [
          { id: "ah-ju-maracuya-agua", n: "Maracuyá", d: "En agua.", p: 8000 },
          { id: "ah-ju-maracuya-leche", n: "Maracuyá", d: "En leche.", p: 9000 },
          { id: "ah-ju-fresa-agua", n: "Fresa", d: "En agua.", p: 8000 },
          { id: "ah-ju-fresa-leche", n: "Fresa", d: "En leche.", p: 9000 },
          { id: "ah-ju-mora-agua", n: "Mora", d: "En agua.", p: 8000 },
          { id: "ah-ju-mora-leche", n: "Mora", d: "En leche.", p: 9000 },
          { id: "ah-ju-guanabana-agua", n: "Guanábana", d: "En agua.", p: 8000 },
          { id: "ah-ju-guanabana-leche", n: "Guanábana", d: "En leche.", p: 9000 },
          { id: "ah-ju-lulo-agua", n: "Lulo", d: "En agua.", p: 8000 },
          { id: "ah-ju-mango-agua", n: "Mango", d: "En agua.", p: 8000 },
          { id: "ah-ju-mango-leche", n: "Mango", d: "En leche.", p: 9000 },
          { id: "ah-ju-sandia-agua", n: "Sandía", d: "En agua.", p: 8000 },
          { id: "ah-ju-milo-leche", n: "Milo", d: "En leche.", p: 9000 },
        ],
      },
      {
        sec: "Granizados y limonadas",
        items: [
          { id: "ah-gr-maracuya", n: "Maracuyá", d: "", p: 8000 },
          { id: "ah-gr-fresa", n: "Fresa", d: "", p: 8000 },
          { id: "ah-gr-sandia", n: "Sandía", d: "", p: 8000 },
          { id: "ah-gr-mango", n: "Mango", d: "", p: 8000 },
          { id: "ah-gr-cereza", n: "Cereza", d: "", p: 9000 },
          { id: "ah-gr-coco", n: "Coco", d: "", p: 12000 },
          { id: "ah-gr-cafe", n: "Café", d: "", p: 16000 },
          { id: "ah-gr-milo", n: "Milo", d: "", p: 14000 },
        ],
      },
      {
        sec: "Bebidas (sal y limón)",
        items: [
          { id: "ah-sl-soda-azteca", n: "Soda azteca", d: "", p: 8000 },
          { id: "ah-sl-ginger-fuego", n: "Ginger fuego", d: "", p: 8000 },
          { id: "ah-sl-coronita", n: "Coronita bandida", d: "", p: 8000 },
          { id: "ah-sl-aguila", n: "Águila forajida", d: "", p: 8000 },
        ],
      },
      {
        sec: "Cerveza",
        items: [
          { id: "ah-ce-coronita", n: "Coronita", d: "", p: 6500 },
          { id: "ah-ce-aguila", n: "Águila", d: "", p: 6500 },
        ],
      },
      {
        sec: "Gaseosas",
        items: [
          { id: "ah-ga-personal", n: "Personal", d: "", p: 4500 },
          { id: "ah-ga-litro-medio", n: "Litro y medio", d: "", p: 8000 },
          { id: "ah-ga-3-litros", n: "3 litros", d: "", p: 12000 },
          { id: "ah-ga-ginger-15", n: "Ginger litro y medio", d: "", p: 7000 },
          { id: "ah-ga-soda", n: "Soda", d: "", p: 4000 },
          { id: "ah-ga-hit-caja", n: "Hit caja", d: "", p: 5500 },
          { id: "ah-ga-hit-personal", n: "Hit personal", d: "", p: 4500 },
          { id: "ah-ga-pony-personal", n: "Pony personal", d: "", p: 3500 },
          { id: "ah-ga-pony-mini", n: "Pony mini", d: "", p: 2500 },
          { id: "ah-ga-speed", n: "Speed", d: "", p: 2500 },
          { id: "ah-ga-agua", n: "Agua personal", d: "", p: 2500 },
        ],
      },
      {
        sec: "Micheladas",
        items: [
          { id: "ah-mi-maracuya", n: "Maracuyá", d: "Ginger, soda o cerveza.", p: 15000 },
          { id: "ah-mi-fresa", n: "Fresa", d: "Ginger, soda o cerveza.", p: 15000 },
          { id: "ah-mi-cereza", n: "Cereza", d: "Ginger, soda o cerveza.", p: 15000 },
          { id: "ah-mi-mango-biche", n: "Mango biche", d: "Ginger, soda o cerveza.", p: 15000 },
        ],
      },
    ],
  },

  {
    id: "que-fresas",
    nombre: "Qué Fresas",
    cat: "Heladería y Repostería",
    tiempo: "30-45 min",
    abierto: true,
    color: "#e11d48",
    desc: "Heladería y repostería: fresas con crema, granizados, crepes dulces y salados y plátano asado.",
    logo: "",
    carta: [
      {
        sec: "Fresas",
        items: [
          { id: "qf-fr-pequena", n: "Fresas con crema pequeña", d: "Crema casera, fresas frescas, salsas y toppings (1 topping gratis).", p: 13000 },
          { id: "qf-fr-mediana", n: "Fresas con crema mediana", d: "Crema casera, fresas frescas, salsas y toppings (2 toppings gratis).", p: 15000 },
          { id: "qf-fr-grande", n: "Fresas con crema grande", d: "Crema casera, fresas frescas, salsas y toppings (3 toppings gratis).", p: 17000 },
        ],
      },
      {
        sec: "Granizados",
        items: [
          { id: "qf-gr-cafe", n: "Café", d: "", p: 11000 },
          { id: "qf-gr-oreo", n: "Oreo", d: "", p: 11000 },
          { id: "qf-gr-chocorramo", n: "Chocorramo", d: "", p: 11000 },
        ],
      },
      {
        sec: "Crepes dulces",
        items: [
          { id: "qf-cd-platanazo", n: "Platanazo", d: "Cobertura de chocolate, leche en polvo, gomitas, leche condensada y fruta picada.", p: 12000 },
        ],
      },
      {
        sec: "Crepes salados",
        items: [
          { id: "qf-cs-1", n: "Crepe #1", d: "Pollo o carne desmechada en salsa casera, quesillo, maíz tierno, salsa de maíz.", p: 17000 },
          { id: "qf-cs-2", n: "Crepe #2", d: "Pollo o carne desmechada en salsa casera, quesillo, maíz tierno, salsa de maíz.", p: 15000 },
        ],
      },
      {
        sec: "Plátano asado",
        items: [
          { id: "qf-pa-platano", n: "Plátano asado", d: "Pollo y carne desmechada en salsa casera, mantequilla, quesillo, tocineta, salchicha parrillera, guacamole artesanal + jugo gratis del día.", p: 23000 },
        ],
      },
    ],
  },

  {
    id: "zz-chicken-wings",
    nombre: "ZZ Chicken Wings",
    cat: "Comida rápida",
    tiempo: "30-45 min",
    abierto: true,
    color: "#b91c1c",
    desc: "Alitas de pollo por orden, siempre con papas a la francesa. Elige tu salsa favorita.",
    logo: "",
    carta: [
      {
        sec: "Alitas con papas a la francesa",
        items: [
          { id: "zz-al-4", n: "Orden de 4 alitas", d: "Incluye papas a la francesa.", p: 11000, opciones: ZZ_SALSAS },
          { id: "zz-al-6", n: "Orden de 6 alitas", d: "Incluye papas a la francesa.", p: 16000, opciones: ZZ_SALSAS },
          { id: "zz-al-10", n: "Orden de 10 alitas", d: "Incluye papas a la francesa.", p: 23000, opciones: ZZ_SALSAS },
          { id: "zz-al-15", n: "Orden de 15 alitas", d: "Incluye papas a la francesa.", p: 31000, opciones: ZZ_SALSAS },
          { id: "zz-al-20", n: "Orden de 20 alitas", d: "Incluye papas a la francesa.", p: 42000, opciones: ZZ_SALSAS },
          { id: "zz-al-25", n: "Orden de 25 alitas", d: "Incluye papas a la francesa.", p: 52000, opciones: ZZ_SALSAS },
          { id: "zz-al-30", n: "Orden de 30 alitas", d: "Incluye papas a la francesa.", p: 62000, opciones: ZZ_SALSAS },
          { id: "zz-al-35", n: "Orden de 35 alitas", d: "Incluye papas a la francesa.", p: 72000, opciones: ZZ_SALSAS },
          { id: "zz-al-40", n: "Orden de 40 alitas", d: "Incluye papas a la francesa.", p: 82000, opciones: ZZ_SALSAS },
          { id: "zz-al-45", n: "Orden de 45 alitas", d: "Incluye papas a la francesa.", p: 92000, opciones: ZZ_SALSAS },
          { id: "zz-al-50", n: "Orden de 50 alitas", d: "Incluye papas a la francesa.", p: 102000, opciones: ZZ_SALSAS },
        ],
      },
    ],
  },

  {
    id: "chino-doradito-la-pista",
    nombre: "Restaurante Chino El Doradito La Pista",
    cat: "Comida china",
    tiempo: "30-45 min",
    abierto: true,
    color: "#dc2626",
    desc: "Comida china: arroz chino, arroz valenciano y combos de costilla BBQ y pierna pernil.",
    logo: "",
    carta: [
      {
        sec: "Arroz chino",
        items: [
          { id: "ch-ac-1", n: "Arroz chino", d: "Verdura, camarón, pollo desmechado, jamón, lechuga y raíces chinas. Elige el tamaño.", p: 18000, opciones: DORADITO_TAMANOS },
        ],
      },
      {
        sec: "Combo costilla BBQ",
        items: [
          { id: "ch-cb-4", n: "Arroz chino, costilla y papas (4 costillas)", d: "", p: 25000 },
          { id: "ch-cb-5", n: "Arroz chino, costilla y papas (5 costillas)", d: "", p: 32000 },
          { id: "ch-cb-6", n: "Arroz chino, costilla y papas (6 costillas)", d: "", p: 36000 },
          { id: "ch-cb-8", n: "Arroz chino, costilla y papas (8 costillas)", d: "", p: 50000 },
          { id: "ch-cb-10", n: "Arroz chino, costilla y papas (10 costillas)", d: "", p: 64000 },
          { id: "ch-cb-12", n: "Arroz chino, costilla y papas (12 costillas)", d: "", p: 70000 },
        ],
      },
      {
        sec: "Combo pierna pernil",
        items: [
          { id: "ch-cp-1", n: "Arroz chino, pierna pernil y papas (1 pierna)", d: "", p: 25000 },
          { id: "ch-cp-med", n: "Arroz chino, pierna pernil y papas (1/2 pierna)", d: "", p: 32000 },
          { id: "ch-cp-2a", n: "Arroz chino, pierna pernil y papas (2 piernas)", d: "", p: 36000 },
          { id: "ch-cp-2b", n: "Arroz chino, pierna pernil y papas (2 piernas, porción grande)", d: "", p: 50000 },
          { id: "ch-cp-3", n: "Arroz chino, pierna pernil y papas (3 piernas)", d: "", p: 64000 },
          { id: "ch-cp-4", n: "Arroz chino, pierna pernil y papas (4 piernas)", d: "", p: 70000 },
        ],
      },
      {
        sec: "Arroz valenciano",
        items: [
          { id: "ch-av-1", n: "Arroz valenciano", d: "Carne de cerdo, salchicha, verduras, lechuga y raíces. Elige el tamaño.", p: 20000, opciones: DORADITO_VALENCIANO },
        ],
      },
      {
        sec: "Adicionales",
        items: [
          { id: "ch-ad-camaron", n: "Camarón x 100 g", d: "", p: 10000 },
          { id: "ch-ad-papas", n: "Papas a la francesa", d: "", p: 7000 },
          { id: "ch-ad-costilla", n: "Costilla x4 más papas", d: "", p: 15000 },
          { id: "ch-ad-pernil-1", n: "Pierna pernil más papas", d: "", p: 12000 },
          { id: "ch-ad-pernil-2", n: "Pierna pernil más papas (porción grande)", d: "", p: 13000 },
          { id: "ch-ad-icopor", n: "Icopor adicional", d: "", p: 1000 },
        ],
      },
    ],
  },

  {
    id: "cr7-club",
    nombre: "CR7 Club",
    cat: "Restaurante y Comida rápida",
    tiempo: "30-45 min",
    abierto: true,
    color: "#16a34a",
    desc: "Restaurante y comida rápida: carnes a la plancha, pescados y mariscos, hamburguesas, perros, picadas y bebidas.",
    logo: "",
    carta: [
      {
        sec: "Platos a la carta",
        items: [
          { id: "cr-pc-mazorcada", n: "Mazorcada", d: "", p: 50000 },
          { id: "cr-pc-churrasco", n: "Churrasco", d: "", p: 35000 },
          { id: "cr-pc-punta-anca", n: "Punta de anca", d: "", p: 50000 },
          { id: "cr-pc-tomahawk", n: "Tomahawk", d: "", p: 50000 },
          { id: "cr-pc-pechuga-plancha", n: "Pechuga a la plancha", d: "", p: 30000 },
          { id: "cr-pc-pechuga-gratinada", n: "Pechuga gratinada", d: "", p: 40000 },
          { id: "cr-pc-pechuga-hawaiana", n: "Pechuga hawaiana", d: "", p: 40000 },
          { id: "cr-pc-pechuga-champinones", n: "Pechuga a los champiñones", d: "", p: 40000 },
          { id: "cr-pc-cerdo-plancha", n: "Cerdo a la plancha", d: "", p: 35000 },
          { id: "cr-pc-cerdo-hawaiano", n: "Cerdo hawaiano", d: "", p: 40000 },
          { id: "cr-pc-cerdo-gratinado", n: "Cerdo gratinado", d: "", p: 40000 },
          { id: "cr-pc-cerdo-champinones", n: "Cerdo a los champiñones", d: "", p: 40000 },
          { id: "cr-pc-cerdo-ranchero", n: "Cerdo ranchero", d: "", p: 40000 },
          { id: "cr-pc-res-plancha", n: "Res a la plancha", d: "", p: 35000 },
          { id: "cr-pc-marinera", n: "Marinera", d: "", p: 50000 },
          { id: "cr-pc-salmon-marinero", n: "Salmón marinero", d: "", p: 60000 },
          { id: "cr-pc-trucha", n: "Trucha", d: "", p: 50000 },
          { id: "cr-pc-salmon-ajillo", n: "Salmón al ajillo", d: "", p: 50000 },
          { id: "cr-pc-costilla-ahumada", n: "Costilla ahumada", d: "", p: 35000 },
          { id: "cr-pc-parrillada", n: "Parrillada", d: "", p: 50000 },
          { id: "cr-pc-alitas-bbq", n: "Alitas BBQ", d: "", p: 15000 },
          { id: "cr-pc-alitas-rellenas", n: "Alitas rellenas", d: "", p: 20000 },
          { id: "cr-pc-patacon-todo", n: "Patacón con todo", d: "", p: 25000 },
        ],
      },
      {
        sec: "De mar",
        items: [
          { id: "cr-dm-cebiche", n: "Cebiche en copa", d: "", p: 40000 },
          { id: "cr-dm-patacon-camaron", n: "Patacón con camarón", d: "", p: 40000 },
          { id: "cr-dm-cazuela", n: "Cazuela de mariscos", d: "", p: 60000 },
          { id: "cr-dm-arroz-camarones", n: "Arroz con camarones", d: "", p: 40000 },
          { id: "cr-dm-arroz-pollo", n: "Arroz pollo estilo parrilla", d: "", p: 25000 },
          { id: "cr-dm-arroz-paisa", n: "Arroz paisa", d: "", p: 20000 },
          { id: "cr-dm-arroz-chino", n: "Arroz chino", d: "", p: 20000 },
        ],
      },
      {
        sec: "Pescado",
        items: [
          { id: "cr-pz-bagre", n: "Bagre en salsa", d: "", p: 40000 },
          { id: "cr-pz-mojarra-ahumada", n: "Mojarra ahumada", d: "", p: 30000 },
          { id: "cr-pz-cachama-ahumada", n: "Cachama ahumada", d: "", p: 30000 },
          { id: "cr-pz-milanesa", n: "Milanesa de pescado", d: "", p: 30000 },
        ],
      },
      {
        sec: "Hamburguesas",
        items: [
          { id: "cr-ha-sencilla", n: "Sencilla", d: "Carne, vegetales, queso, jamón, ripio (pan o plátano).", p: 12000 },
          { id: "cr-ha-doble", n: "Doble carne", d: "2 carnes, vegetales, queso, jamón, ripio (pan o plátano).", p: 15000 },
          { id: "cr-ha-campesina", n: "Campesina", d: "3 carnes, vegetales, queso, jamón, ripio, huevo frito (pan o plátano).", p: 25000 },
          { id: "cr-ha-vegetariana", n: "Vegetariana", d: "Carne de lentejas, vegetales, ripio, huevo (pan o plátano).", p: 17000 },
          { id: "cr-ha-xl", n: "Burguer XL", d: "3 carnes, vegetales, queso, jamón, ripio (pan o plátano).", p: 19000 },
          { id: "cr-ha-ranchera", n: "Ranchera", d: "2 carnes, vegetales, queso, maíz, jamón, tocineta, chorizo, ripio (pan o plátano).", p: 20000 },
          { id: "cr-ha-hawaiana", n: "Hawaiana", d: "2 carnes, vegetales, queso, jamón, ripio, piña (pan o plátano).", p: 20000 },
          { id: "cr-ha-shrimp", n: "Shrimp burguer", d: "2 carnes, vegetales, queso, jamón, ripio, camarones (pan o plátano).", p: 20000 },
          { id: "cr-ha-cocamaron", n: "Hamburguesa cocamarón", d: "2 carnes, verdura, camarones.", p: 25000 },
        ],
      },
      {
        sec: "Salchipapa",
        items: [
          { id: "cr-sp-sencillo", n: "Sencillo", d: "Queso, salchicha, papa a la francesa.", p: 12000 },
          { id: "cr-sp-salchipollo", n: "Salchipollo", d: "Queso, salchicha, huevo de codorniz, maíz, papa a la francesa.", p: 17000 },
        ],
      },
      {
        sec: "Chorizo y picadas",
        items: [
          { id: "cr-ch-chorizo", n: "Chorizo", d: "Chorizo, papa a la francesa y ensalada.", p: 12000 },
          { id: "cr-ch-choripapa", n: "Choripapa", d: "Queso, chorizo, huevo de codorniz, papa a la francesa.", p: 13000 },
          { id: "cr-ch-choripollo", n: "Choripollo", d: "Queso, chorizo, pollo, maíz, papa a la francesa.", p: 17000 },
        ],
      },
      {
        sec: "Burrito",
        items: [
          { id: "cr-bu-sencillo", n: "Sencillo", d: "Carnes, vegetales, queso, papa a la francesa.", p: 15000 },
        ],
      },
      {
        sec: "Perros calientes",
        items: [
          { id: "cr-pe-sencillo", n: "Sencillo", d: "Queso, pan, salchicha, ripio.", p: 12000 },
          { id: "cr-pe-super", n: "Super perro", d: "Queso, pan, chorizo, tocineta, maíz, ripio.", p: 17000 },
          { id: "cr-pe-hawaiano", n: "Hawaiano", d: "Pan, salchicha, queso, jamón, ripio, piña.", p: 15000 },
        ],
      },
      {
        sec: "Porciones",
        items: [
          { id: "cr-po-papa", n: "Porción de papa a la francesa", d: "", p: 7000 },
          { id: "cr-po-codorniz", n: "Porción de huevos de codorniz", d: "", p: 7000 },
          { id: "cr-po-patacon", n: "Porción de patacón", d: "", p: 7000 },
          { id: "cr-po-yuca", n: "Porción de yuca", d: "", p: 7000 },
          { id: "cr-po-ensalada", n: "Porción de ensalada", d: "", p: 7000 },
        ],
      },
      {
        sec: "Bebidas",
        items: [
          { id: "cr-be-limonada", n: "Limonada personal", d: "", p: 6000 },
          { id: "cr-be-limonada-coco", n: "Limonada de coco", d: "", p: 13000 },
          { id: "cr-be-cerezada", n: "Cerezada", d: "", p: 7000 },
          { id: "cr-be-jugo-agua", n: "Jugos naturales en agua", d: "", p: 9000 },
          { id: "cr-be-jugo-leche", n: "Jugos naturales en leche", d: "", p: 9000 },
        ],
      },
    ],
  },

  {
    id: "kaitse-coffee",
    nombre: "Kaitse Coffee",
    cat: "Café y Repostería",
    tiempo: "30-45 min",
    abierto: true,
    color: "#9a3412",
    desc: "Café de especialidad y repostería: lattes, brunch, ramen, sándwiches, hamburguesas gourmet, cuchareables y tortas.",
    logo: "",
    carta: [
      {
        sec: "Bebidas frías",
        items: [
          { id: "ka-bf-latte", n: "Latte", d: "Caramel, canela, vainilla, coconut o mocca.", p: 14000 },
          { id: "ka-bf-latte-tradicional", n: "Latte tradicional", d: "", p: 12000 },
          { id: "ka-bf-chai", n: "Chai Latte", d: "Aromas dulces de canela, vainilla y clavos.", p: 14000 },
          { id: "ka-bf-taro", n: "Taro Latte", d: "", p: 14000 },
          { id: "ka-bf-matcha", n: "Matcha Latte", d: "", p: 13000 },
          { id: "ka-bf-oreo", n: "Oreo Latte", d: "", p: 14000 },
          { id: "ka-bf-strawberry-matcha", n: "Strawberry Matcha", d: "", p: 13000 },
          { id: "ka-bf-tiramisu", n: "Tiramisú Latte", d: "Notas de cacao y café inspirado en el postre clásico.", p: 14000 },
          { id: "ka-bf-granizado-cafe", n: "Granizado de café", d: "", p: 10000 },
          { id: "ka-bf-granizado-milo", n: "Granizado de Milo", d: "", p: 10000 },
          { id: "ka-bf-limonada-coco", n: "Limonada de coco", d: "", p: 13000 },
          { id: "ka-bf-copacabana", n: "Copacabana", d: "Limonada cremosa y un toque cítrico refrescante.", p: 13000 },
          { id: "ka-bf-limonada", n: "Limonada", d: "Maracuyá, lulo, fresa o sandía.", p: 8000 },
          { id: "ka-bf-amazonica", n: "Limonada Amazónica", d: "Maracuyá y lulo en soda.", p: 13000 },
          { id: "ka-bf-silvestre", n: "Limonada Silvestre", d: "Fresa y sandía en soda.", p: 13000 },
        ],
      },
      {
        sec: "Brunch",
        items: [
          { id: "ka-br-aguacate", n: "Tostada de Aguacate", d: "Crema de aguacate, pollo mechado, maicitos, cilantro fresco.", p: 13000 },
          { id: "ka-br-campestre", n: "Tostada Campestre", d: "Pollo mechado, champiñones acompañado de una salsa con queso doble crema.", p: 13000 },
          { id: "ka-br-frutos-rojos", n: "Tostada Frutos Rojos", d: "Queso crema, frutos rojos.", p: 15000 },
          { id: "ka-br-ranch", n: "Tostada Ranch", d: "Huevos fritos al punto, doble queso, salchicha ranchera, tomates cherry.", p: 15000 },
          { id: "ka-br-banano", n: "Tostada de Banano", d: "Crema de maní, banano fresco, trocitos de almendra, salsa de chocolate.", p: 15000 },
          { id: "ka-br-croissants", n: "Mini Croissants", d: "Mini croissants tostados, huevos cremosos con jamón.", p: 14000 },
        ],
      },
      {
        sec: "Ramen",
        items: [
          { id: "ka-ra-huevo", n: "Ramen con Huevo", d: "Huevos cocidos al punto, suave tocineta y cilantro fresco.", p: 12000 },
          { id: "ka-ra-carne", n: "Ramen con Carne", d: "Base de carne molida con delicados fideos de harina acompañado de queso fundido.", p: 18000 },
          { id: "ka-ra-pollo", n: "Ramen con Pollo", d: "Fideos de harina, pollo mechado con queso doble crema fundido.", p: 18000 },
        ],
      },
      {
        sec: "Galletas",
        items: [
          { id: "ka-ga-pistacho", n: "Pistacho", d: "", p: 5000 },
          { id: "ka-ga-leche-klim", n: "Leche Klim", d: "", p: 5000 },
          { id: "ka-ga-cafe", n: "Café", d: "", p: 5000 },
          { id: "ka-ga-chocolate", n: "Chocolate", d: "", p: 5000 },
        ],
      },
      {
        sec: "Sándwiches",
        items: [
          { id: "ka-sa-miel", n: "Sándwich Miel", d: "Triple queso con miel mostaza.", p: 8000 },
          { id: "ka-sa-jamon", n: "Sándwich Jamón", d: "Queso doble crema fresco, jamón y salsa dulce.", p: 12000 },
          { id: "ka-sa-pollo", n: "Sándwich de Pollo", d: "Pollo mechado, triple queso, jamón de pavo, lechuga fresca.", p: 16000 },
        ],
      },
      {
        sec: "Hamburguesas",
        items: [
          { id: "ka-ha-mestiza", n: "Hamburguesa Mestiza", d: "Carne al punto, queso fresco, chorizo santarrosano con pimentón en salsa BBQ, puré de aguacate.", p: 17000 },
          { id: "ka-ha-casa", n: "De la Casa", d: "Carne al punto, doble queso, jamón, huevo frito, puré de aguacate acompañado de suave tocineta.", p: 21000 },
          { id: "ka-ha-campestre", n: "Campestre", d: "Carne al punto, champiñones, pollo en salsa de queso, lechuga fresca.", p: 24000 },
          { id: "ka-ha-marinera", n: "Marinera", d: "Carne al punto, camarones, mix de mariscos en salsa de queso con salsa de la casa, almejas.", p: 26000 },
        ],
      },
      {
        sec: "Bebidas calientes",
        items: [
          { id: "ka-bc-americano", n: "Café Americano", d: "", p: 3000 },
          { id: "ka-bc-latte", n: "Latte", d: "Caramel, canela, vainilla, coconut o mocca.", p: 8000 },
          { id: "ka-bc-latte-tradicional", n: "Latte tradicional", d: "", p: 7000 },
          { id: "ka-bc-chocolate", n: "Chocolate con malvaviscos", d: "", p: 10000 },
          { id: "ka-bc-milo", n: "Milo", d: "", p: 10000 },
        ],
      },
      {
        sec: "Cuchareables",
        items: [
          { id: "ka-cu-frutos-rojos", n: "Frutos Rojos", d: "", p: 9000 },
          { id: "ka-cu-tiramisu", n: "Tiramisú", d: "", p: 10000 },
          { id: "ka-cu-milo", n: "Milo", d: "Cremosas y delicadas capas de galletas bañadas en café con un toque de cacao.", p: 9000 },
          { id: "ka-cu-leche-klim", n: "Leche Klim", d: "", p: 9000 },
        ],
      },
      {
        sec: "Tortas",
        items: [
          { id: "ka-to-temporada", n: "De Temporada", d: "Tortas artesanales con sabores que cambian cada semana, hechas para sorprenderte en cada visita.", p: 8000 },
        ],
      },
      {
        sec: "Adiciones",
        items: [
          { id: "ka-ad-tapioca", n: "Tapioca", d: "", p: 1000 },
          { id: "ka-ad-chantilly", n: "Chantilly", d: "", p: 3000 },
          { id: "ka-ad-nota-sabor", n: "Nota de sabor", d: "Caramel, canela, vainilla, coconut o mocca.", p: 1000 },
        ],
      },
    ],
  },

  {
    id: "doble-capricho",
    nombre: "Doble Capricho Antojos y Más",
    cat: "Comida rápida y postres",
    tiempo: "30-45 min",
    abierto: true,
    color: "#c026d3",
    desc: "Antojos mexicanos y más: birria, quesabirrias, sushi, enchiladas, postres, granizados y bebidas.",
    logo: "",
    horario: {
      lun: { abre: "16:00", cierra: "21:00" },
      mar: { abre: "16:00", cierra: "21:00" },
      mie: { abre: "16:00", cierra: "21:00" },
      jue: { abre: "16:00", cierra: "21:00" },
      vie: { abre: "16:00", cierra: "22:00" },
      sab: { abre: "16:00", cierra: "22:00" },
      dom: { abre: "16:00", cierra: "22:00" },
    },
    carta: [
      {
        sec: "Birriamen",
        items: [
          { id: "dc-bi-birriamen", foto: "assets/doble-capricho/birriamen.webp", n: "Birriamen", d: "Ramen sumergido en consomé de birria, servido con carne deshebrada, cebolla, cilantro fresco y rodaja de limón.", p: 23000 },
        ],
      },
      {
        sec: "Quesabirrias",
        items: [
          { id: "dc-qb-x3", foto: "assets/doble-capricho/quesabirrias-x3.webp", n: "Quesabirrias x3", d: "Incluye 3 quesabirrias, consomé de birria y salsa.", p: 25000 },
          { id: "dc-qb-familiar", foto: "assets/doble-capricho/quesabirrias-x7.webp", n: "Quesabirrias combo familiar x7", d: "Incluye 7 quesabirrias, consomé de birria y salsa.", p: 51000 },
        ],
      },
      {
        sec: "Sushi",
        items: [
          {"id": "dc-su-sushi", "n": "Sushi", "d": "10 bocados crocantes con proteína a elección, queso crema, aguacate, pepino y salsa Tampico. Solo fines de semana o por encargo.", "p": 34000, "foto": "assets/doble-capricho/sushi.webp", "opciones": [{"nombre": "Proteína", "opciones": [{"n": "Crunchy Chicken Roll"}, {"n": "Roll camarón Crispy"}]}]},
        ],
      },
      {
        sec: "Enchiladas",
        items: [
          {"id": "dc-en-pollo", "n": "Enchiladas de pollo", "d": "Flautas de tortilla rellenas de pollo, bañadas en salsa roja con queso mozzarella derretido. Con salsa agria, pico de gallo y aguacate.", "p": 24000, "foto": "assets/doble-capricho/enchiladas.webp"},
        ],
      },
      { sec: "Burritos", items: [
          {"id": "dc-bu-burrito", "n": "Burrito Doble Capricho", "d": "Tortilla con carne a la birria, pollo en salsa roja, quesillo, maíz tierno, pico de gallo y guacamole.", "p": 26000, "foto": "assets/doble-capricho/burrito.webp"},
        ] },
      {
        sec: "Tenders",
        items: [
          {"id": "dc-te-pollo", "n": "Tender de pollo", "d": "5 tenders de pechuga en panko crujiente con papas a la francesa, 2 salsas y un vaso de gaseosa.", "p": 26000, "foto": "assets/doble-capricho/tenders.webp"},
        ],
      },
      {
        sec: "Copa merengonera",
        items: [
          { id: "dc-cm-copa", foto: "assets/doble-capricho/copa-merengonera.webp", n: "Copa merengonera", d: "Escoge 2 frutas, 2 toppings y 1 salsa. Frutas: banano, mango o fresa. Toppings: quesillo, brownie, galleta Oreo, almendras fileteadas o gomitas. Salsas: lechera, chocolate o arequipe.", p: 14000 },
        ],
      },
      {
        sec: "Paletas preparadas",
        items: [
          { id: "dc-pa-mango-biche", foto: "assets/doble-capricho/paleta-mango-biche.webp", n: "Paleta de maracumango", d: "Con chamoy, tajín y porción de gomas enchiladas.", p: 8000 },
        ],
      },
      {
        sec: "Jugos naturales",
        items: [
          {"id": "dc-ju-agua", "n": "Jugos naturales en agua", "d": "Naranja piña, Maracuyá mango, Maracuyá lulo, Frutos rojos.", "p": 7000, "foto": "assets/doble-capricho/jugo-agua.webp", "opciones": [{"nombre": "Sabor", "opciones": [{"n": "Naranja piña"}, {"n": "Maracuyá mango"}, {"n": "Maracuyá lulo"}, {"n": "Frutos rojos"}]}]},
          {"id": "dc-ju-leche", "n": "Jugos naturales en leche", "d": "Frutos rojos, Fresa, Mango.", "p": 8000, "foto": "assets/doble-capricho/jugo-leche.webp", "opciones": [{"nombre": "Sabor", "opciones": [{"n": "Frutos rojos"}, {"n": "Fresa"}, {"n": "Mango"}]}]},
        ],
      },
      {
        sec: "Sodas saborizadas",
        items: [
          {"id": "dc-so-saborizadas", "n": "Sodas saborizadas", "d": "Sandía Lychee, Mango biche, Maracuyá, Sandía.", "p": 12000, "foto": "assets/doble-capricho/soda-sandia-lychee.webp", "opciones": [{"nombre": "Sabor", "opciones": [{"n": "Sandía Lychee", "foto": "assets/doble-capricho/soda-sandia-lychee.webp"}, {"n": "Mango biche", "foto": "assets/doble-capricho/soda-mango-biche.webp"}, {"n": "Maracuyá", "foto": "assets/doble-capricho/soda-maracuya.webp"}, {"n": "Sandía", "foto": "assets/doble-capricho/soda-sandia.webp"}]}]},
        ],
      },
      {
        sec: "Mangonada y fresada",
        items: [
          { id: "dc-mf-mangonada", foto: "assets/doble-capricho/mangonada-completa.webp", n: "Mangonada", d: "Granizado de mango con chamoy, tajín, gomas y fruta picada.", p: 15000 },
          { id: "dc-mf-fresada", n: "Fresada", d: "Granizado de fresa con chamoy, tajín, gomas y fruta picada.", p: 15000, agotado: true },
        ],
      },
      {
        sec: "Limonadas",
        items: [
          {"id": "dc-li-sabores", "n": "Limonadas", "d": "Sandía, Cereza, Hierbabuena, Coco.", "p": 12000, "foto": "assets/doble-capricho/limonada-sandia.webp", "opciones": [{"nombre": "Sabor", "opciones": [{"n": "Sandía", "foto": "assets/doble-capricho/limonada-sandia.webp"}, {"n": "Cereza", "foto": "assets/doble-capricho/limonada-cereza.webp"}, {"n": "Hierbabuena", "foto": "assets/doble-capricho/limonada-hierbabuena.webp"}, {"n": "Coco", "foto": "assets/doble-capricho/limonada-coco.webp"}]}]},
          { id: "dc-li-natural-vaso", n: "Limonada casera natural (vaso personal)", d: "", p: 4000 },
        ],
      },
      {
        sec: "Otras bebidas",
        items: [
          { id: "dc-ot-agua-mini", foto: "assets/doble-capricho/agua-mini.webp", n: "Botella mini de agua", d: "", p: 2000 },
          { id: "dc-ot-cocacola-15", n: "Coca-Cola 1.5 L", d: "", p: 9000 },
          { id: "dc-ot-cocacola-vaso", foto: "assets/doble-capricho/vaso-completo.webp", n: "Vaso de Coca-Cola", d: "", p: 3000 },
          { id: "dc-ot-soda-botella", foto: "assets/doble-capricho/soda-botella.webp", n: "Soda botella", d: "", p: 4000 },
        ],
      },
    ],
  },

  {
    id: "que-chingon",
    nombre: "Qué Chingón",
    cat: "Comida mexicana y granizados",
    tiempo: "30-45 min",
    abierto: true,
    color: "#16a34a",
    desc: "Antojos mexicanos: frutas enchiladas, dorilocos, granizados con chamoy, cantaritos y tacos.",
    logo: "",
    carta: [
      {
        sec: "Frutas enchiladas",
        items: [
          { id: "qc-fe-pequeno", n: "Pequeño", d: "", p: 12000 },
          { id: "qc-fe-grande", n: "Grande", d: "", p: 25000 },
        ],
      },
      {
        sec: "Dorilocos",
        items: [
          { id: "qc-do-pequeno", n: "Pequeño", d: "Clásico, Especial o Bien Chingón.", p: 12000 },
          { id: "qc-do-mediano", n: "Mediano", d: "Clásico, Especial o Bien Chingón.", p: 16000 },
          { id: "qc-do-grande", n: "Grande", d: "Clásico, Especial o Bien Chingón.", p: 23000 },
        ],
      },
      {
        sec: "Granizados",
        items: [
          { id: "qc-gr-pequeno", n: "Pequeño 9 oz", d: "Más chamoy, más sabor.", p: 8000 },
          { id: "qc-gr-mediano", n: "Mediano 12 oz", d: "Más chamoy, más sabor.", p: 12000 },
          { id: "qc-gr-grande", n: "Grande 16 oz", d: "Más chamoy, más sabor.", p: 16000 },
        ],
      },
      {
        sec: "Cantaritos",
        items: [
          { id: "qc-ca-tradicional", n: "Tradicional", d: "Tamaño personal o dúo.", p: 16000 },
          { id: "qc-ca-mango", n: "Mango", d: "Tamaño personal o dúo.", p: 40000 },
          { id: "qc-ca-maracuya", n: "Maracuyá", d: "Tamaño personal o dúo.", p: 40000 },
        ],
      },
      {
        sec: "Tacos chingones",
        items: [
          { id: "qc-ta-x3", n: "Tacos x3", d: "Birria, pollo o mixtos.", p: 15000 },
          { id: "qc-ta-x5", n: "Tacos x5", d: "Birria, pollo o mixtos.", p: 25000 },
        ],
      },
    ],
  },

  {
    id: "establo",
    nombre: "Establo",
    cat: "Comida rápida y parrillada",
    tiempo: "30-45 min",
    abierto: true,
    color: "#78350f",
    desc: "Comida rápida y parrillada: hamburguesas artesanales, carnes, picadas, salchipapas, cócteles y bebidas.",
    logo: "",
    carta: [
      {
        sec: "Entradas",
        items: [
          { id: "es-ent-patacones", n: "Patacones con hogao", d: "Patacones crocantes con hogao tradicional preparado artesanalmente.", p: 12000 },
          { id: "es-ent-aros", n: "Aros de cebolla", d: "Aros de cebolla gruesos, crujientes y dorados a la perfección.", p: 14000 },
          { id: "es-ent-empanadas", n: "Empanadas Establo", d: "Empanaditas crujientes rellenas de sabor auténtico.", p: 17000 },
        ],
      },
      {
        sec: "Hamburguesas",
        items: [
          { id: "es-ha-clasica", n: "Clásica", d: "Pan artesanal, 150 g de carne de res, cebolla morada, vegetales y queso mozzarella.", p: 18000 },
          { id: "es-ha-campesina", n: "Campesina", d: "Pan artesanal, 150 g de carne, hogao, huevo frito, maduritos, cebolla morada, queso y vegetales.", p: 25000 },
          { id: "es-ha-mexicana", n: "Mexicana", d: "Pan artesanal, 150 g de carne, guacamole, birria de res, jalapeños, pico de gallo, crema agria y quesos.", p: 25000 },
          { id: "es-ha-bacon", n: "Bacon burger", d: "Pan artesanal, 150 g de carne, mermelada de tocineta, queso cheddar y salsa de pepinillos.", p: 26000 },
          { id: "es-ha-caquetena", n: "Caqueteña", d: "Pan artesanal, 150 g de carne, chorizo ahumado, maduritos, queso cuajada y lechuga fresca.", p: 26000 },
          { id: "es-ha-tocineta", n: "Tocineta", d: "Pan artesanal, 150 g de carne, tocineta, aros de cebolla y queso cheddar.", p: 26000 },
          { id: "es-ha-smash", n: "Smash burger", d: "Pan artesanal, 210 g de carne de res gratinada en queso cheddar, base de queso crema y mermelada de pimentón.", p: 28000 },
          { id: "es-ha-establo", n: "Establo", d: "Pan artesanal, 150 g de carne, filete de pechuga, carne desmechada, maduro, tocineta, chorizo, huevo frito, jamón, hogao, huevos de codorniz, champiñones, tomate, cebolla y triple queso.", p: 48000 },
        ],
      },
      {
        sec: "Carnes",
        items: [
          { id: "es-ca-churrasco", n: "Churrasco", d: "320 g de corte de res con marmoleo acompañado de papas en casco.", p: 40000 },
          { id: "es-ca-costillas", n: "Costillas", d: "300 g de costilla ahumada en salsa BBQ de naranja con papa en casco.", p: 36000 },
          { id: "es-ca-pechuga", n: "Pechuga a la plancha", d: "320 g de pechuga jugosa acompañada con papa en cascos.", p: 30000 },
        ],
      },
      {
        sec: "Platos especiales",
        items: [
          { id: "es-pe-mazorcada", n: "Mazorcada personal", d: "Carne y pollo desmechados, chorizo, queso mozzarella, maíz tierno, huevos de codorniz y papas a la francesa.", p: 24000 },
          { id: "es-pe-burrito", n: "Burrito Establo", d: "Tortilla de maíz con carne y pollo desmechados, maíz tierno, lechuga, tomate, queso mozzarella y huevos de codorniz con papas a la francesa.", p: 30000 },
        ],
      },
      {
        sec: "Picadas",
        items: [
          { id: "es-pi-establo", n: "Establo", d: "300 g de carne de res, cerdo y pollo, chorizo, papas a la francesa y patacones.", p: 34000 },
          { id: "es-pi-dos", n: "Para dos personas", d: "Carne de res, cerdo y pollo, chorizo, salchicha, papas a la francesa y patacones con salsas.", p: 65000 },
          { id: "es-pi-tres", n: "Para tres personas", d: "Carne de res, cerdo y pollo, chorizo, salchicha, papas a la francesa y patacones con salsas.", p: 75000 },
          { id: "es-pi-cuatro", n: "Para cuatro personas", d: "Carne de res, cerdo y pollo, chorizo, salchicha, papas a la francesa y patacones con salsas.", p: 85000 },
        ],
      },
      {
        sec: "Salchipapas",
        items: [
          { id: "es-sp-tradicional", n: "Tradicional", d: "Papas a la francesa, salchicha, tocineta en trozos y queso mozzarella.", p: 18000 },
          { id: "es-sp-cheddar", n: "Cheddar", d: "Papas en casco con especias, salchicha americana, pollo desmechado, tocineta y queso cheddar gratinado.", p: 28000 },
          { id: "es-sp-dos", n: "Establo para dos", d: "Papas a la francesa, papa en casco, salchicha americana, chorizo, pollo desmechado, carne desmechada, tocineta y queso.", p: 38000 },
        ],
      },
      {
        sec: "Menú infantil",
        items: [
          { id: "es-mi-nuggets", n: "Nuggets de pollo", d: "Trocitos de pollo doraditos con papas a la francesa.", p: 22000 },
        ],
      },
      {
        sec: "Postres",
        items: [
          { id: "es-po-cuchareables", n: "Cuchareables", d: "Frutos rojos, brownie y leche Klim.", p: 14000 },
        ],
      },
      {
        sec: "Adiciones",
        items: [
          { id: "es-ad-papas", n: "Papas a la francesa", d: "", p: 8000 },
          { id: "es-ad-carne", n: "Carne hamburguesa", d: "", p: 10000 },
          { id: "es-ad-queso", n: "Queso", d: "", p: 5000 },
        ],
      },
      {
        sec: "Cócteles",
        items: [
          { id: "es-co-margarita", n: "Margarita", d: "Tequila, blue curacao, limón y sirope.", p: 22000 },
          { id: "es-co-mojito-coronita", n: "Mojito coronita", d: "Bacardí, limón, sirope, hierbabuena y coronita.", p: 28000 },
          { id: "es-co-mojito", n: "Mojito", d: "Ron, Coca-Cola y limón.", p: 20000 },
        ],
      },
      {
        sec: "Sodas italianas",
        items: [
          { id: "es-si-sodas", n: "Sodas italianas", d: "Fresa lychee, frutos rojos o maracuyá.", p: 15000 },
        ],
      },
      {
        sec: "Vino",
        items: [
          { id: "es-vi-copa", n: "Copa de vino", d: "", p: 14000 },
          { id: "es-vi-tinto-verano", n: "Tinto de verano", d: "", p: 16000 },
          { id: "es-vi-botella", n: "Botella de vino", d: "", p: 50000 },
        ],
      },
      {
        sec: "Micheladas",
        items: [
          { id: "es-mi-cereza", n: "Cereza", d: "", p: 15000 },
          { id: "es-mi-maracuya", n: "Maracuyá", d: "", p: 15000 },
          { id: "es-mi-mango", n: "Mango", d: "", p: 15000 },
        ],
      },
      {
        sec: "Cerveza",
        items: [
          { id: "es-ce-coronita", n: "Coronita", d: "", p: 7000 },
          { id: "es-ce-aguila-light", n: "Águila light", d: "", p: 7000 },
          { id: "es-ce-club-colombia", n: "Club Colombia", d: "", p: 7000 },
          { id: "es-ce-aguila-negra", n: "Águila negra", d: "", p: 7000 },
        ],
      },
      {
        sec: "Jugos naturales",
        items: [
          { id: "es-ju-agua-leche", n: "Agua y leche", d: "Fresa, mora, maracuyá, lulo, mango y guanábana.", p: 10000 },
        ],
      },
      {
        sec: "Limonadas",
        items: [
          { id: "es-li-coco", n: "Coco", d: "", p: 12000 },
          { id: "es-li-cereza", n: "Cereza", d: "", p: 12000 },
          { id: "es-li-hierbabuena", n: "Hierbabuena", d: "", p: 12000 },
          { id: "es-li-mango", n: "Mango", d: "", p: 12000 },
          { id: "es-li-maracuya", n: "Maracuyá", d: "", p: 12000 },
          { id: "es-li-citrica", n: "Cítrica", d: "", p: 12000 },
          { id: "es-li-jarra", n: "Jarra de limonada", d: "", p: 16000 },
          { id: "es-li-media-jarra", n: "Media jarra de limonada", d: "", p: 10000 },
        ],
      },
      {
        sec: "Bebidas",
        items: [
          { id: "es-be-milo", n: "Milo", d: "", p: 10000 },
          { id: "es-be-gaseosa-personal", n: "Gaseosa personal", d: "", p: 6000 },
          { id: "es-be-gaseosa-15", n: "Gaseosa 1.5 L", d: "", p: 12000 },
          { id: "es-be-soda", n: "Soda", d: "", p: 6000 },
          { id: "es-be-agua", n: "Agua", d: "", p: 4000 },
        ],
      },
    ],
  },

  {
    id: "barril-de-migue",
    nombre: "El Barril de Migue",
    cat: "Comida rápida y parrillada",
    tiempo: "30-45 min",
    abierto: true,
    color: "#92400e",
    desc: "Comida rápida y parrillada: pizzas, hamburguesas, carnes al barril, alitas, arepas, quesadillas, patacones y bebidas.",
    logo: "",
    carta: [
      {
        sec: "Pizzas",
        items: [
          { id: "mg-pz-pizza", n: "Pizza", d: "Elige sabor y tamaño. Hawaiana: piña y jamón · Pardo's: jamón, salami, pepperoni, pollo y champiñones · Carnes frías: jamón, salami y pepperoni · Mexicana: carne, tomate y jalapeño · Vegetariana: cebolla, tomate, lechuga, champiñones y maíz · Napolitana: tomate y orégano · Criolla: carne, maíz y pepperoni · Champiñón: pollo y champiñones · Mixta: jamón, salami, pepperoni, pollo, champiñones y piña · Tropical: piña, uvas y cerezas. Todas con queso.", p: 11000, opciones: MIGUE_PIZZA },
        ],
      },
      {
        sec: "Lasaña y panzeroti",
        items: [
          { id: "mg-la-junior", n: "Lasaña junior", d: "", p: 16000 },
          { id: "mg-la-grande", n: "Lasaña grande", d: "", p: 22000 },
          { id: "mg-la-panzeroti", n: "Panzeroti", d: "", p: 18000 },
        ],
      },
      {
        sec: "Hamburguesas",
        items: [
          { id: "mg-ha-clasica", n: "Hamburguesa clásica", d: "150 g de carne, lechuga, jamón, tomate, queso, cebolla caramelizada, salsas y ripio.", p: 16000 },
          { id: "mg-ha-especial", n: "Hamburguesa especial", d: "150 g de carne, tocineta, huevo, lechuga, jamón, tomate, queso, cebolla caramelizada, salsas y ripio.", p: 21000 },
          { id: "mg-ha-mixta", n: "Hamburguesa mixta", d: "150 g de carne, pollo, tocineta, lechuga, jamón, tomate, doble queso, cebolla caramelizada, salsas y ripio.", p: 23000 },
          { id: "mg-ha-todo-terreno", n: "Hamburguesa todo terreno", d: "150 g de carne, pollo, salchicha ranchera, tocineta, lechuga, jamón, tomate, doble queso, cebolla caramelizada, salsas y ripio.", p: 26000 },
          { id: "mg-ha-burgmigue", n: "Burgmigue", d: "Doble carne, maíz tierno, chorizo, tocineta, doble queso, lechuga, jamón, tomate, cebolla caramelizada, salsas, ripio y porción de papa a la francesa.", p: 32000 },
        ],
      },
      {
        sec: "Sabores premium",
        items: [
          { id: "mg-pr-punta-anca", n: "Punta de anca", d: "Papa a la francesa, patacón, ensalada y chimichurri.", p: 48000 },
          { id: "mg-pr-churrasco", n: "Churrasco", d: "Papa a la francesa, patacón, ensalada y chimichurri.", p: 48000 },
          { id: "mg-pr-especialidad", n: "Especialidad al barril", d: "Res y cerdo al barril acompañado de ensalada, papa a la francesa y patacones.", p: 38000 },
          { id: "mg-pr-picada", n: "Picada", d: "Carne de res y cerdo al barril, pollo, salchicha, chorizo, papa a la francesa, platanitos, salsas, lechuga, tomate y aguacate.", p: 35000 },
          { id: "mg-pr-costillas", n: "Costillas al barril", d: "Costillas de cerdo con salsa BBQ de la casa, acompañadas de ensalada, papa a la francesa y patacón.", p: 35000 },
        ],
      },
      {
        sec: "Especialidades de Migue",
        items: [
          { id: "mg-em-mazorcada", n: "Mazorcada", d: "Carne de res y cerdo al barril, maíz tierno, pechuga, chorizo, salchicha, ripio, jamón y lechuga.", p: 30000 },
          { id: "mg-em-pechuga-plancha", n: "Pechuga a la plancha", d: "300 g de pechuga, acompañada de ensalada, papa a la francesa y patacón.", p: 28000 },
          { id: "mg-em-pechuga-gratinada", n: "Pechuga gratinada", d: "300 g de pechuga, quesillo, acompañada de ensalada, papa a la francesa y patacón.", p: 30000 },
          { id: "mg-em-pechuga-hawaiana", n: "Pechuga hawaiana", d: "300 g de pechuga, piña, quesillo, jamón, acompañada de ensalada, papa a la francesa y patacón.", p: 35000 },
          { id: "mg-em-pechuga-ranchera", n: "Pechuga ranchera", d: "300 g de pechuga, maíz, salchicha ranchera, quesillo, acompañada de ensalada, papa a la francesa y patacón.", p: 35000 },
        ],
      },
      {
        sec: "Hot dogs",
        items: [
          { id: "mg-hd-clasico", n: "Perro clásico", d: "Salchicha americana, pan, queso, ripio y salsas.", p: 13000 },
          { id: "mg-hd-mixto", n: "Perro mixto", d: "Salchicha americana, pollo, tocineta, pan, queso, ripio y salsas.", p: 18000 },
          { id: "mg-hd-todo-terreno", n: "Perro todo terreno", d: "Salchicha americana, pollo, carne al barril, chorizo, tocineta, queso, ripio y salsas.", p: 22000 },
          { id: "mg-hd-dog-migue", n: "Dog Migue", d: "Salchicha americana, pollo, carne al barril, tocineta, pan, maíz tierno, chorizo, queso, ripio, salsas y porción de papa.", p: 27000 },
        ],
      },
      {
        sec: "Alitas BBQ",
        items: [
          { id: "mg-al-x3", n: "Alitas x3", d: "Acompañadas de papa a la francesa, patacones y ensalada a la vinagreta.", p: 20000 },
          { id: "mg-al-x6", n: "Alitas x6", d: "Acompañadas de papa a la francesa, patacones y ensalada a la vinagreta.", p: 32000 },
          { id: "mg-al-x10", n: "Alitas x10", d: "Acompañadas de papa a la francesa, patacones y ensalada a la vinagreta.", p: 48000 },
        ],
      },
      {
        sec: "Salchipapas",
        items: [
          { id: "mg-sa-gratinada", n: "Salchipapa gratinada", d: "Papa, salchicha a la llanera, queso y salsa.", p: 14000 },
          { id: "mg-sa-especial", n: "Salchipapa especial", d: "Papa, salchicha a la llanera, huevos de codorniz, queso, jamón, tocineta y salsa.", p: 18000 },
          { id: "mg-sa-mixta", n: "Salchipapa mixta", d: "Papa, salchicha a la llanera, carne, huevos de codorniz, chorizo, tocineta, queso y salsas.", p: 21000 },
          { id: "mg-sa-todo-terreno", n: "Salchipapa todo terreno", d: "Papa a la francesa, carne al barril, chorizo, salchicha a la llanera, tocineta, queso y salsa.", p: 25000 },
          { id: "mg-sa-salchimigue", n: "Salchimigue", d: "Papa a la francesa, carne al barril, maíz tierno, pollo, chorizo, salchicha a la llanera, ripio, lechuga, queso y salsa.", p: 35000 },
        ],
      },
      {
        sec: "Arepas",
        items: [
          { id: "mg-ar-mixta", n: "Arepa mixta", d: "Carne y pollo desmechado, jamón, queso, maíz.", p: 14000 },
          { id: "mg-ar-pollo-tocineta", n: "Arepa pollo y tocineta", d: "Pollo desmechado, tocineta, jamón, queso, maíz.", p: 16000 },
          { id: "mg-ar-ranchera", n: "Arepa ranchera", d: "Carne desmechada, queso, salchicha, tocineta, maíz, jamón.", p: 18000 },
          { id: "mg-ar-tipica", n: "Arepa típica", d: "Carne desmechada, queso, chicharrón, chorizo, maíz, jamón.", p: 18000 },
          { id: "mg-ar-con-todo", n: "Arepa con todo", d: "Carne de res y de cerdo, pollo, chorizo, salchicha, jamón, tocineta y queso.", p: 22000 },
        ],
      },
      {
        sec: "Chorizos",
        items: [
          { id: "mg-ch-briza", n: "Chorizo briza", d: "", p: 14000 },
        ],
      },
      {
        sec: "Combo infantil",
        items: [
          { id: "mg-ci-combo", n: "Combo infantil", d: "Mini hamburguesa, papa a la francesa y jugo en cajita.", p: 14000 },
        ],
      },
      {
        sec: "Camarones",
        items: [
          { id: "mg-cm-ceviche", n: "Ceviche de camarones", d: "", p: 32000 },
          { id: "mg-cm-cazuela", n: "Cazuela de mariscos", d: "", p: 45000 },
        ],
      },
      {
        sec: "Quesadillas",
        items: [
          { id: "mg-qu-mixta", n: "Quesadilla mixta", d: "Carne y pollo desmechado, queso, jamón, aguacate, lechuga, tomate y salsa.", p: 20000 },
          { id: "mg-qu-pollo-tocineta", n: "Quesadilla pollo y tocineta", d: "Pollo desmechado, tocineta, jamón, queso, aguacate, lechuga, tomate y salsa.", p: 22000 },
          { id: "mg-qu-ranchera", n: "Quesadilla ranchera", d: "Carne desmechada, chorizo, maíz, queso, jamón, salchicha a la llanera, aguacate, lechuga, tomate, tocineta y salsa.", p: 28000 },
          { id: "mg-qu-tipica", n: "Quesadilla típica", d: "Carne desmechada, chicharrón, maíz, jamón, chorizo, aguacate, lechuga, tomate y salsa.", p: 18000 },
          { id: "mg-qu-con-todo", n: "Quesadilla con todo", d: "Carne de res y cerdo al barril, pechuga, chorizo, salchicha a la llanera, queso, jamón, tocineta, maíz tierno, aguacate, lechuga, tomate y salsas.", p: 32000 },
        ],
      },
      {
        sec: "Patacones",
        items: [
          { id: "mg-pa-mixto", n: "Patacón mixto", d: "Carne y pollo desmechado, queso, jamón, aguacate, lechuga y salsa.", p: 20000 },
          { id: "mg-pa-pollo-tocineta", n: "Patacón pollo y tocineta", d: "Pollo desmechado, tocineta, jamón, queso, aguacate, lechuga y salsa.", p: 22000 },
          { id: "mg-pa-tipico", n: "Patacón típico", d: "Carne desmechada, chicharrón, maíz, jamón, chorizo, aguacate, lechuga y salsa.", p: 28000 },
          { id: "mg-pa-ranchero", n: "Patacón ranchero", d: "Carne desmechada, maíz, queso, jamón, salchicha a la llanera, aguacate, lechuga, tocineta y salsa.", p: 28000 },
          { id: "mg-pa-con-todo", n: "Patacón con todo", d: "Carne de res y cerdo al barril, pechuga, chorizo, salchicha a la llanera, queso, jamón, tocineta, maíz tierno, aguacate, lechuga y salsas.", p: 32000 },
        ],
      },
      {
        sec: "Bebidas",
        items: [
          { id: "mg-be-lim-cerezada", n: "Limonada cerezada", d: "", p: 13000 },
          { id: "mg-be-lim-coco", n: "Limonada coco", d: "", p: 13000 },
          { id: "mg-be-lim-sandia", n: "Limonada sandía", d: "", p: 13000 },
          { id: "mg-be-lim-maracumango", n: "Limonada maracumango", d: "", p: 13000 },
          { id: "mg-be-lim-citrica", n: "Limonada cítrica", d: "", p: 6000 },
          { id: "mg-be-gran-agua", n: "Granizados en agua", d: "", p: 10000 },
          { id: "mg-be-gran-leche", n: "Granizados en leche", d: "", p: 12000 },
          { id: "mg-be-gran-cafe-licor", n: "Granizado de café con licor", d: "", p: 15000 },
          { id: "mg-be-gran-cafe", n: "Granizado de café sin licor", d: "", p: 12000 },
          { id: "mg-be-jugo-agua", n: "Jugos naturales en agua", d: "", p: 7000 },
          { id: "mg-be-jugo-leche", n: "Jugos naturales en leche", d: "", p: 9000 },
          { id: "mg-be-milo", n: "Milo frío", d: "", p: 9000 },
          { id: "mg-be-ginger-soda", n: "Ginger y soda preparada", d: "", p: 7000 },
        ],
      },
      {
        sec: "Micheladas",
        items: [
          { id: "mg-mi-frutos-rojos", n: "Frutos rojos", d: "Soda o Ginger $14.000 · Cerveza $16.000.", p: 14000, opciones: MIGUE_MICHELADA },
          { id: "mg-mi-mango", n: "Mango", d: "Soda o Ginger $14.000 · Cerveza $16.000.", p: 14000, opciones: MIGUE_MICHELADA },
          { id: "mg-mi-maracumango", n: "Maracumango", d: "Soda o Ginger $14.000 · Cerveza $16.000.", p: 14000, opciones: MIGUE_MICHELADA },
          { id: "mg-mi-tropical", n: "Tropical", d: "Soda o Ginger $14.000 · Cerveza $16.000.", p: 14000, opciones: MIGUE_MICHELADA },
        ],
      },
    ],
  },

  {
    id: "fruti-delicias-chaira",
    nombre: "Fruti Delicias del Chairá",
    cat: "Heladería",
    tiempo: "30-45 min",
    abierto: true,
    color: "#ec4899",
    desc: "Heladería: ensaladas de frutas, copas, postres, helados para niños y bebidas.",
    logo: "",
    carta: [
      {
        sec: "Ensaladas de frutas",
        items: [
          { id: "fd-ef-sencilla", n: "Ensalada de frutas sencilla", d: "", p: 10000 },
          { id: "fd-ef-especial", n: "Ensalada de frutas especial", d: "", p: 18000 },
        ],
      },
      {
        sec: "Copas",
        items: [
          { id: "fd-co-frutas", n: "Copa de frutas", d: "", p: 10000 },
          { id: "fd-co-chocolate", n: "Copa de chocolate", d: "", p: 10000 },
          { id: "fd-co-especial", n: "Copa especial", d: "", p: 10000 },
          { id: "fd-co-durazno", n: "Copa de durazno", d: "", p: 10000 },
          { id: "fd-co-explosion", n: "Explosión de chocolate", d: "", p: 10000 },
          { id: "fd-co-manzana", n: "Copa de manzana", d: "", p: 10000 },
          { id: "fd-co-breva", n: "Copa breva", d: "", p: 10000 },
        ],
      },
      {
        sec: "Postres y especialidades",
        items: [
          { id: "fd-po-banana-split", n: "Banana split", d: "", p: 10000 },
          { id: "fd-po-brownie", n: "Brownie", d: "", p: 10000 },
          { id: "fd-po-conchita", n: "Conchita", d: "", p: 10000 },
          { id: "fd-po-fresas-helado", n: "Fresas con helado", d: "", p: 10000 },
          { id: "fd-po-oblea-fruity", n: "Oblea fruity", d: "", p: 12000 },
          { id: "fd-po-manteadas", n: "Manteadas", d: "", p: 10000 },
          { id: "fd-po-fresas-chocolate", n: "Fresas achocolatadas", d: "", p: 10000 },
          { id: "fd-po-mini-frutal", n: "Mini helado frutal", d: "", p: 10000 },
        ],
      },
      {
        sec: "Helados para niños",
        items: [
          { id: "fd-ni-ensalada", n: "Ensalada para niños", d: "", p: 10000 },
          { id: "fd-ni-mini", n: "Mini helados", d: "", p: 8000 },
          { id: "fd-ni-gusanito", n: "Gusanito", d: "", p: 8000 },
          { id: "fd-ni-cerdito", n: "Cerdito", d: "", p: 8000 },
          { id: "fd-ni-osito", n: "Osito", d: "", p: 10000 },
          { id: "fd-ni-ratoncito", n: "Ratoncito", d: "", p: 8000 },
          { id: "fd-ni-gatico", n: "Gatico", d: "", p: 10000 },
          { id: "fd-ni-payasito", n: "Payasito", d: "", p: 8000 },
          { id: "fd-ni-pinochito", n: "Pinochito", d: "", p: 8000 },
          { id: "fd-ni-cucurucho", n: "Cucurucho", d: "", p: 5000 },
          { id: "fd-ni-pollito", n: "Pollito", d: "", p: 8000 },
          { id: "fd-ni-pinata", n: "Copa piñata", d: "", p: 10000 },
          { id: "fd-ni-masmelo", n: "Copa masmelo", d: "", p: 10000 },
        ],
      },
      {
        sec: "Bebidas",
        items: [
          { id: "fd-be-soda-frutal", n: "Soda frutal", d: "", p: 10000 },
          { id: "fd-be-milo", n: "Milo", d: "", p: 8000 },
          { id: "fd-be-jugos", n: "Jugos naturales", d: "", p: 7000 },
          { id: "fd-be-micheladas", n: "Micheladas", d: "", p: 10000 },
          { id: "fd-be-ginger", n: "Ginger", d: "", p: 5000 },
          { id: "fd-be-limonada-coco", n: "Limonada de coco", d: "", p: 10000 },
          { id: "fd-be-cerezadas", n: "Cerezadas", d: "", p: 10000 },
          { id: "fd-be-gran-maracumango", n: "Granizado de maracumango", d: "", p: 12000 },
          { id: "fd-be-gran-capuchino", n: "Granizado de capuchino", d: "", p: 12000 },
          { id: "fd-be-citrica", n: "Cítrica", d: "", p: 12000 },
          { id: "fd-be-salpicon", n: "Salpicón", d: "", p: 1000 },
        ],
      },
    ],
  },

  {
    id: "chino-el-fenix",
    nombre: "Restaurante Chino El Fénix",
    cat: "Comida china",
    tiempo: "30-45 min",
    abierto: true,
    color: "#dc2626",
    desc: "Comida china: arroces paisa, ranchero, mixto, valenciano y chino, con tamaños a elegir, y combos.",
    logo: "",
    carta: [
      {
        sec: "Arroces",
        items: [
          { id: "fx-ar-paisa", n: "Arroz paisa", d: "Carne de cerdo, pollo, tocineta, costilla, plátano maduro, maíz, cebolla y verduras. Elige el tamaño.", p: 25000, opciones: FENIX_TAMANOS },
          { id: "fx-ar-ranchero", n: "Arroz ranchero", d: "Carne de cerdo, costilla, chorizo, salchicha, cebolla y verduras. Elige el tamaño.", p: 25000, opciones: FENIX_TAMANOS },
          { id: "fx-ar-mixto", n: "Arroz mixto", d: "Cerdo, pollo, camarón, costilla, maíz, cebolla, verduras y raíz china. Elige el tamaño.", p: 25000, opciones: FENIX_TAMANOS },
          { id: "fx-ar-valenciana", n: "Arroz a la valenciana", d: "Salchicha, cerdo, pollo frito, cebolla, verduras y raíz china. Elige el tamaño.", p: 25000, opciones: FENIX_TAMANOS },
          { id: "fx-ar-chino", n: "Arroz chino", d: "Camarón, pollo desmechado, cebolla, raíz china y verduras.", p: 17000 },
        ],
      },
      {
        sec: "Combos",
        items: [
          { id: "fx-co-arroz-chino", n: "Combo arroz chino", d: "Arroz chino con camarón, pollo desmechado, cebolla, verdura, raíz china, elección entre costilla o pollo y papas a la francesa. Elige el tamaño.", p: 33000, opciones: FENIX_COMBO_TAMANOS },
        ],
      },
    ],
  },

  {
    id: "obleas-y-mas",
    nombre: "Obleas & Más",
    cat: "Heladería y Repostería",
    tiempo: "30-45 min",
    abierto: true,
    color: "#f59e0b",
    desc: "Delicias del siempre volver: obleas, solteritas, helados, waffles, saladitos y bebidas.",
    logo: "",
    carta: [
      {
        sec: "Obleas",
        items: [
          { id: "om-ob-tradicional", n: "Oblea tradicional", d: "Oblea con arequipe.", p: 4000 },
          { id: "om-ob-artesanal", n: "Oblea artesanal", d: "Oblea con arequipe y salsa artesanal de mora.", p: 5000 },
          { id: "om-ob-crema", n: "Oblea crema", d: "Oblea con arequipe y crema de leche.", p: 6000 },
          { id: "om-ob-queso", n: "Oblea queso", d: "Oblea con arequipe y quesillo.", p: 8000 },
          { id: "om-ob-queso-crema", n: "Oblea queso y crema", d: "Oblea con arequipe, quesillo y crema de leche.", p: 10000 },
          { id: "om-ob-milo", n: "Oblea Milo", d: "Oblea con arequipe, quesillo, crema de leche y Milo.", p: 12000 },
          { id: "om-ob-doble-leche", n: "Oblea doble leche", d: "Oblea con arequipe, leche en polvo, quesillo y crema de leche.", p: 12000 },
          { id: "om-ob-delyoblea", n: "Oblea delyoblea", d: "Oblea con arequipe, quesillo, salsa artesanal de mora, coco rallado y maní.", p: 12000 },
          { id: "om-ob-delysalsas", n: "Oblea delysalsas", d: "Oblea con arequipe, salsa artesanal de mora, quesillo y crema de leche.", p: 12000 },
          { id: "om-ob-pasion-frutal", n: "Oblea pasión frutal", d: "Oblea con arequipe, salsa artesanal de mora, quesillo y fruta.", p: 13000 },
          { id: "om-ob-frutal", n: "Oblea frutal", d: "Oblea con arequipe, quesillo, fruta y crema de leche.", p: 14000 },
          { id: "om-ob-fruta-milo", n: "Oblea fruta Milo", d: "Oblea con arequipe, salsa artesanal de mora, crema de leche, quesillo, fruta, Milo y maní.", p: 17000 },
          { id: "om-ob-nachos", n: "Oblea nachos", d: "Quesillo, fresas o durazno, chantilly, obleas en forma de nachos, arequipe y chocolate.", p: 18000 },
        ],
      },
      {
        sec: "Solteritas",
        items: [
          { id: "om-so-tradicional", n: "Solterita tradicional", d: "Solterita con leche condensada.", p: 3000 },
          { id: "om-so-cremosa", n: "Solterita cremosa", d: "Solterita con crema de leche y leche condensada.", p: 4000 },
          { id: "om-so-queso", n: "Solterita queso", d: "Solterita con quesillo y leche condensada.", p: 5000 },
          { id: "om-so-dely", n: "Solterita dely", d: "Solterita con quesillo, leche condensada, salsa artesanal de mora y maní o coco.", p: 5000 },
          { id: "om-so-artesanal", n: "Solterita artesanal", d: "Solterita con quesillo, salsa artesanal de mora y leche condensada.", p: 5500 },
          { id: "om-so-queso-crema", n: "Solterita queso y crema", d: "Solterita con crema de leche y quesillo.", p: 6000 },
          { id: "om-so-chantilly", n: "Solterita chantilly", d: "Solterita con quesillo y chantilly.", p: 8000 },
          { id: "om-so-waffle", n: "Solterita waffle", d: "Solterita con quesillo, salsa de mora artesanal, leche condensada y una bola de helado.", p: 9000 },
        ],
      },
      {
        sec: "Adiciones obleas y solteritas",
        items: [
          { id: "om-ao-obleas", n: "Adición de obleas", d: "", p: 1000 },
          { id: "om-ao-coco-mani", n: "Adición de coco o maní", d: "", p: 1500 },
          { id: "om-ao-salsa", n: "Adición de salsa", d: "", p: 2000 },
          { id: "om-ao-frutas", n: "Adición de frutas", d: "", p: 3000 },
          { id: "om-ao-crema", n: "Adición de crema de leche", d: "", p: 3000 },
          { id: "om-ao-milo", n: "Adición de Milo", d: "", p: 3000 },
          { id: "om-ao-queso", n: "Adición de queso", d: "", p: 4000 },
        ],
      },
      {
        sec: "Helados",
        items: [
          { id: "om-he-fresas-crema", n: "Fresas con crema", d: "Trozos de fresas en crema de la casa, helado, quesillo y chantilly. Elige el tamaño.", p: 12000,
            opciones: [{ nombre: "Tamaño", opciones: [{ n: "Pequeña" }, { n: "Mediana", precio: 3000 }, { n: "Grande", precio: 5000 }] }] },
          { id: "om-he-ensalada", n: "Ensalada de frutas", d: "Banano, mango, papaya, manzana, fresas, quesillo, helado y crema.", p: 18000 },
          { id: "om-he-queso", n: "Copa queso", d: "Dos bolas de helado, dos capas de quesillo, chantilly y salsa de mora artesanal.", p: 16000 },
          { id: "om-he-maracumango", n: "Maracumango", d: "Helado de vainilla con fruta de maracuyá, quesillo, crema de leche, helado de maracuyá y trozos de mango.", p: 16000 },
          { id: "om-he-frutal", n: "Copa frutal", d: "Combinación de frutas con helado, quesillo y chantilly.", p: 16000 },
          { id: "om-he-festival", n: "Copa festival", d: "Dos bolas de helado, trozos de torta, fruta, chantilly y salsa artesanal.", p: 14000 },
          { id: "om-he-fantasia", n: "Copa fantasía", d: "Dos bolas de helado en medio de trozos de fruta, decoradas con fresas y chantilly.", p: 14000 },
          { id: "om-he-crujiente", n: "Copa crujiente", d: "Helado de chocolate y de vainilla, tres capas de chococrispis, crema de leche y yogurt.", p: 13000 },
          { id: "om-he-frutos-amarillos", n: "Copa frutos amarillos", d: "Una bola de helado, duraznos, mango, chantilly y salsa de maracuyá.", p: 13000 },
          { id: "om-he-frutos-rojos", n: "Copa frutos rojos", d: "Una bola de helado, fresas, manzana roja, cereza, chantilly y salsa de mora.", p: 13000 },
          { id: "om-he-sunday", n: "Copa sunday", d: "Dos bolas de helado, salsa de fresa, maní en el medio, chantilly y galleta.", p: 11000 },
          { id: "om-he-affogato", n: "Affogato", d: "Café con helado y chantilly.", p: 11000 },
          { id: "om-he-malteada", n: "Malteada", d: "Batido de helado en leche.", p: 11000 },
          { id: "om-he-michelada-mango", n: "Michelada de mango", d: "Mango biche y pintón en jugo de mango con sal y limón.", p: 11000 },
          { id: "om-he-fruta", n: "Fruta (porción)", d: "", p: 10000 },
        ],
      },
      {
        sec: "Waffles",
        items: [
          { id: "om-wa-sencillo", n: "Waffle sencillo", d: "2 frutas, chantilly y 1 salsa.", p: 13000 },
          { id: "om-wa-queso", n: "Waffle con queso", d: "2 frutas, queso, chantilly y 1 salsa.", p: 15000 },
          { id: "om-wa-helado", n: "Waffle con helado", d: "2 frutas, helado, salsa y chantilly.", p: 15000 },
          { id: "om-wa-especial", n: "Waffle especial", d: "", p: 18000 },
        ],
      },
      {
        sec: "Salpicón y banana split",
        items: [
          { id: "om-sp-sencillo", n: "Salpicón sencillo", d: "", p: 10000 },
          { id: "om-sp-helado", n: "Salpicón con helado", d: "", p: 13000 },
          { id: "om-sp-queso-helado", n: "Salpicón con queso y helado", d: "", p: 16000 },
          { id: "om-sp-especial", n: "Salpicón especial con todo", d: "", p: 18000 },
          { id: "om-bs-sencilla", n: "Banana split sencilla", d: "", p: 12000 },
          { id: "om-bs-helado", n: "Banana split especial con helado", d: "", p: 15000 },
          { id: "om-bs-queso", n: "Banana split especial con queso", d: "", p: 15000 },
          { id: "om-bs-todo", n: "Banana split especial con todo", d: "", p: 18000 },
        ],
      },
      {
        sec: "Infantil",
        items: [
          { id: "om-mi-raton", n: "Ratón", d: "", p: 8000 },
          { id: "om-mi-payasito", n: "Payasito", d: "", p: 8000 },
          { id: "om-mi-oceano", n: "Océano azul", d: "Una bola de helado de chicle, chantilly, bolitas de chocolate y gomitas de delfines y estrellas.", p: 9000 },
          { id: "om-mi-gusanito", n: "Gusanito", d: "", p: 11000 },
          { id: "om-mi-osito", n: "Osito", d: "", p: 11000 },
        ],
      },
      {
        sec: "Adiciones helado",
        items: [
          { id: "om-ah-frutas", n: "Adición de frutas", d: "", p: 2000 },
          { id: "om-ah-queso", n: "Adición de queso", d: "", p: 3000 },
          { id: "om-ah-chantilly", n: "Adición de chantilly", d: "", p: 3000 },
          { id: "om-ah-bola", n: "Bola de helado", d: "", p: 3500 },
        ],
      },
      {
        sec: "Saladitos",
        items: [
          { id: "om-sa-sandwich-queso", n: "Sándwich solo queso", d: "", p: 5000 },
          { id: "om-sa-sandwich-jyq", n: "Sándwich jamón y queso", d: "", p: 7000 },
          { id: "om-sa-sandwich-verdura", n: "Sándwich sencillo con verdura", d: "", p: 10000 },
          { id: "om-sa-sandwich-ranchero", n: "Sándwich ranchero", d: "", p: 15000 },
          { id: "om-sa-sandwich-pollo", n: "Sándwich pollo", d: "", p: 15000 },
          { id: "om-sa-panzerotti", n: "Panzerotti", d: "Elige el sabor.", p: 5500,
            opciones: [{ nombre: "Sabor", opciones: [{ n: "Pollo" }, { n: "Criollo" }, { n: "Ranchero" }, { n: "Hawaiano" }] }] },
          { id: "om-sa-deditos", n: "Deditos", d: "Elige el relleno.", p: 4000,
            opciones: [{ nombre: "Relleno", opciones: [{ n: "Solo queso" }, { n: "Arequipe y queso" }, { n: "Bocadillo y queso" }] }] },
        ],
      },
      {
        sec: "Bebidas frías",
        items: [
          { id: "om-bf-michelada", n: "Michelada frutal", d: "Elige sabor y base.", p: 11000,
            opciones: [
              { nombre: "Sabor", opciones: [{ n: "Cereza y fresa" }, { n: "Maracumango" }] },
              { nombre: "Base", opciones: [{ n: "Soda" }, { n: "Ginger" }, { n: "Cerveza Póker o Águila", precio: 1000 }, { n: "Coronita", precio: 2000 }] },
            ] },
          { id: "om-bf-gran-frutales", n: "Granizado frutal", d: "", p: 8000 },
          { id: "om-bf-gran-maracuya", n: "Granizado de maracuyá", d: "", p: 9000 },
          { id: "om-bf-gran-maracumango", n: "Granizado de maracumango", d: "", p: 9000 },
          { id: "om-bf-gran-milo", n: "Granizado de Milo", d: "", p: 11000 },
          { id: "om-bf-gran-cafe", n: "Granizado de café", d: "", p: 11000 },
          { id: "om-bf-jugo-agua", n: "Jugo natural en agua", d: "", p: 7000 },
          { id: "om-bf-jugo-soda", n: "Jugo natural en soda", d: "", p: 7000 },
          { id: "om-bf-jugo-leche", n: "Jugo natural en leche", d: "", p: 8000 },
          { id: "om-bf-soda", n: "Soda preparada", d: "Con sal y limón.", p: 7000 },
          { id: "om-bf-avena", n: "Avena natural de hojuelas", d: "", p: 7000 },
          { id: "om-bf-milo", n: "Milo frío", d: "", p: 9000 },
          { id: "om-bf-lim-maracuya", n: "Limonada de maracuyá", d: "", p: 11000 },
          { id: "om-bf-lim-maracumango", n: "Limonada de maracumango", d: "", p: 11000 },
          { id: "om-bf-lim-cerezada", n: "Limonada cerezada", d: "", p: 11000 },
          { id: "om-bf-lim-hierbabuena", n: "Limonada de hierbabuena", d: "", p: 11000 },
          { id: "om-bf-lim-coco", n: "Limonada de coco", d: "", p: 12000 },
          { id: "om-bf-ad-chantilly", n: "Adición de chantilly (bebidas)", d: "", p: 3000 },
        ],
      },
      {
        sec: "Bebidas calientes",
        items: [
          { id: "om-bc-aromatica", n: "Aromática sencilla", d: "", p: 2000 },
          { id: "om-bc-aromatica-doble", n: "Aromática doble", d: "", p: 4000 },
          { id: "om-bc-cafe-prensa", n: "Café en prensa", d: "", p: 4000 },
          { id: "om-bc-chocolate-agua", n: "Chocolate en agua", d: "", p: 5000 },
          { id: "om-bc-cafe-leche", n: "Café en leche", d: "", p: 5000 },
          { id: "om-bc-aromatica-rojos", n: "Aromática frutos rojos", d: "", p: 6000 },
          { id: "om-bc-aromatica-amarillos", n: "Aromática frutos amarillos", d: "", p: 6000 },
          { id: "om-bc-chocolate-leche", n: "Chocolate en leche", d: "", p: 6500 },
          { id: "om-bc-milo", n: "Milo caliente", d: "", p: 7000 },
        ],
      },
    ],
  },

  {
    id: "chaira-gourmet",
    nombre: "Chairá Gourmet",
    cat: "Almuerzos y Comida casera",
    tiempo: "30-45 min",
    abierto: true,
    color: "#b45309",
    desc: "Comidas para toda ocasión. Barrio Primavera, a una cuadra de la Clínica Chairá (esquina antiguo Herbalife).",
    logo: "",
    carta: [],
    // Menú del día: solo se muestra en la fecha indicada. Los días siguientes se publica desde el panel.
    almuerzo: {
      activo: true,
      fecha: "2026-10-17",
      titulo: "Menú del día",
      desc: "Acompañado de arroz, ensalada, maduro cocido y limonada.",
      precio: 13000,
      foto: "",
      grupos: [
        {
          nombre: "Plato",
          tipo: "unico",
          opciones: [
            { n: "Menú del día", precio: 13000 },
            { n: "Especial del día: Churrasquillo", precio: 16000 },
          ],
        },
        { nombre: "Sopa", tipo: "unico", opciones: [{ n: "Ajiaco" }] },
        { nombre: "Principio", tipo: "unico", opciones: [{ n: "Arveja" }, { n: "Macarrón" }] },
        {
          nombre: "Proteína",
          tipo: "unico",
          mostrarSi: { grupo: "Plato", valor: "Menú del día" },
          opciones: [
            { n: "Carne en bistec" },
            { n: "Cerdo a la plancha" },
            { n: "Cerdo BBQ" },
            { n: "Pollo en salsa criolla" },
            { n: "Pechuga a la plancha" },
            { n: "Pechuga en salsa de maracuyá" },
            { n: "Pechuga BBQ" },
            { n: "Pechuga en salsa mielmostaza" },
            { n: "Pechuga en salsa de naranja" },
          ],
        },
      ],
    },
  },

  {
    id: "atemporal",
    nombre: "Atemporal",
    // Oculto: Atemporal va a organizar su propia carta desde su panel y la publica cuando esté lista.
    visible: false,
    // La carta la maneja el negocio desde su panel: la copia de este archivo
    // NUNCA reemplaza la suya (no sale "Revisar carta nueva").
    cartaPropia: true,
    cat: "Bebidas y Postres",
    tiempo: "30-45 min",
    abierto: true,
    color: "#7c5a3c",
    desc: "Granizados, frappés y smoothies, postres caseros y detalles para regalar.",
    logo: "",
    carta: [
      {
        sec: "Bebidas",
        items: [
          { id: "at-be-fresa-smoothie", n: "Instante de fresa smoothie sin chantilly", d: "Bebida granizada de fresa a base de leche, 354 ml.", p: 14000 },
          { id: "at-be-mora-smoothie", n: "Instante de mora smoothie sin chantilly", d: "Bebida granizada de mora a base de leche, 354 ml.", p: 14000 },
          { id: "at-be-uva-smoothie-354", n: "Eternidad uva smoothie sin chantilly", d: "Bebida granizada de uva a base de leche, 354 ml.", p: 13000 },
          { id: "at-be-uva-smoothie-473", n: "Momento uva smoothie", d: "Bebida granizada de uva a base de leche, 473 ml.", p: 17000 },
          { id: "at-be-coco-granizado", n: "Eternidad coco granizado", d: "Bebida granizada de coco a base de leche, 354 ml.", p: 16000 },
          { id: "at-be-chocolate-granizado", n: "Momento de chocolate granizado", d: "Bebida granizada de chocolate a base de leche, 473 ml, crema chantilly.", p: 26000 },
          { id: "at-be-cafe-frappe-16oz", n: "Momento de café frappé", d: "Bebida de café granizado y productos lácteos, crema chantilly, 16 oz.", p: 19000 },
          { id: "at-be-cafe-frappe-sin", n: "Café frappé sin chantilly", d: "Bebida granizada de café y productos lácteos, 12 oz.", p: 16000 },
          { id: "at-be-milo-frappe", n: "Instante de milo frappé", d: "Bebida granizada de café y productos lácteos, 12 oz.", p: 20000 },
          { id: "at-be-milo-frappe-sin", n: "Instante de milo frappé sin chantilly", d: "Bebida granizada de milo y café, a base de leche, 354 ml.", p: 16000 },
          { id: "at-be-caramelo-frappe-sin", n: "Instante de caramelo frappé sin chantilly", d: "Bebida granizada de caramelo, vainilla y café, a base de leche, crema chantilly.", p: 15000 },
          { id: "at-be-limon-granizado", n: "El limón granizado", d: "Bebida granizada de limón a base de agua, 600 ml.", p: 12000 },
          { id: "at-be-iced-soda", n: "El iced soda sal/limón", d: "Bebida crujiente con limón, sal y cubos de hielo, 600 ml.", p: 13000 },
          { id: "at-be-hit-500", n: "Jugo Hit x 500 ml", d: "", p: 4500 },
        ],
      },
      {
        sec: "Postres",
        items: [
          { id: "at-po-piazza", n: "Postre de Piazza", d: "Postre en tres leches casero con barquillos Piazza y arequipe, crema chantilly.", p: 19000 },
          { id: "at-po-achiras", n: "Postre de achiras", d: "Postre de achiras casero, achiras huilenses, bizcochos de maíz y arequipe, crema chantilly.", p: 19000 },
        ],
      },
      {
        sec: "Accesorios y regalos",
        items: [
          { id: "at-ac-termo-beige", n: "Termo Atemporal light goma plus 750 ml beige", d: "Termo de 750 ml, la combinación perfecta entre practicidad y elegancia.", p: 95000 },
          { id: "at-ac-mono-marron", n: "Moño de tela marrón", d: "Moño de tela con clip sujetador, hecho a mano.", p: 3000 },
          { id: "at-ac-mono-vinotinto", n: "Moño de tela vinotinto", d: "Moño de tela hecho a mano.", p: 3000 },
          { id: "at-ac-tarjeta-gato", n: "Tarjeta amigo secreto / gato rebelde", d: "Tarjeta de papel glossy waterproof con ilustración de amigo secreto, gato rebelde.", p: 1000 },
        ],
      },
    ],
  },
  {
    id: "croasan-bloom",
    nombre: "Croasan Bloom",
    cat: "Cafetería y postres",
    tiempo: "Por confirmar",
    abierto: true,
    color: "#A34658",
    desc: "Croasanes salados y dulces, granizados y bebidas calientes.",
    logo: "",
    horario: {
      lun: { abre: "15:30", cierra: "22:30" },
      mar: { abre: "15:30", cierra: "22:30" },
      mie: { abre: "15:30", cierra: "22:30" },
      jue: { abre: "15:30", cierra: "22:30" },
      vie: { abre: "15:30", cierra: "22:30" },
      sab: { abre: "15:30", cierra: "22:30" },
      dom: { abre: "15:30", cierra: "22:30" },
    },
    carta: [
      {
        sec: "Salados",
        items: [
          { id: "cb-sandwich-pollo", n: "Sándwich de pollo gratinado", d: "", p: 16000, foto: "assets/croasan-bloom/sandwich-pollo-hd.webp" },
          { id: "cb-jamon-queso", n: "Croasan de jamón y queso", d: "Con vegetales frescos.", p: 16000, foto: "assets/croasan-bloom/jamon-queso-hd.webp" },
          { id: "cb-pollo-jamon", n: "Croasan de pollo, jamón y queso", d: "", p: 19000, foto: "assets/croasan-bloom/pollo-jamon.webp" },
          { id: "cb-carne", n: "Croasan de carne desmechada", d: "Con vegetales frescos, pepinillos, jamón y queso.", p: 19000 },
          { id: "cb-sandwich-carne", n: "Sándwich de carne desmechada", d: "Con vegetales frescos.", p: 16000, foto: "assets/croasan-bloom/sandwich-carne.webp" },
          { id: "cb-mixto", n: "Croasan mixto", d: "Lechuga, tomate, carne desmechada, pollo desmechado, tocineta, queso y pepinillos.", p: 22000, foto: "assets/croasan-bloom/mixto.webp" },
          { id: "cb-perro-sencillo", n: "Perro caliente sencillo", d: "Salchicha, cebolla caramelizada, tocineta, queso gratinado con maíz tierno.", p: 15000, foto: "assets/croasan-bloom/perro-sencillo.webp" },
          { id: "cb-perro-especial", n: "Perro caliente especial", d: "Cebolla caramelizada, salchicha, carne desmechada, salsas de la casa y queso gratinado con maíz tierno.", p: 17000, foto: "assets/croasan-bloom/perro-especial-hd.webp" },
        ],
      },
      {
        sec: "Dulces",
        items: [
          { id: "cb-dulce", n: "Croasan dulce", d: "Con fresa, banano y crema de la casa.", p: 15000, foto: "assets/croasan-bloom/dulce-hd.webp" },
          { id: "cb-nutella", n: "Croasan de Nutella con maní", d: "", p: 14000 },
          { id: "cb-cuchareable", n: "Cuchareable", d: "Con banano, fresas, arándanos, crema de la casa y granola.", p: 15000, foto: "assets/croasan-bloom/cuchareable-hd.webp" },
        ],
      },
      {
        sec: "Bebidas frías",
        items: [
          { id: "cb-gran-cafe", n: "Granizado de café", d: "", p: 13000, foto: "assets/croasan-bloom/gran-cafe.webp" },
          { id: "cb-gran-milo", n: "Granizado de Milo", d: "", p: 13000, foto: "assets/croasan-bloom/gran-milo.webp" },
          { id: "cb-gran-maracuya", n: "Granizado de maracuyá", d: "", p: 12000, foto: "assets/croasan-bloom/gran-maracuya.webp" },
          { id: "cb-gran-fresa", n: "Granizado de fresa", d: "", p: 13000, foto: "assets/croasan-bloom/gran-fresa.webp" },
          { id: "cb-gran-oreo", n: "Granizado de Oreo", d: "", p: 13000, foto: "assets/croasan-bloom/gran-oreo-hd.webp" },
          { id: "cb-gran-mora", n: "Granizado de mora", d: "", p: 13000, foto: "assets/croasan-bloom/gran-mora.webp" },
          { id: "cb-milo-frio", n: "Milo frío", d: "", p: 11000, foto: "assets/croasan-bloom/milo-frio.webp" },
          { id: "cb-dalgona-frio", n: "Café Dalgona frío", d: "", p: 9000, foto: "assets/croasan-bloom/dalgona-frio.webp" },
        ],
      },
      {
        sec: "Bebidas calientes",
        items: [
          { id: "cb-milo-caliente", n: "Milo caliente", d: "", p: 7000, foto: "assets/croasan-bloom/milo-caliente.webp" },
          { id: "cb-chocolisto", n: "Chocolisto caliente", d: "", p: 6000, foto: "assets/croasan-bloom/chocolisto.webp" },
          { id: "cb-dalgona-caliente", n: "Café Dalgona caliente", d: "", p: 8000, foto: "assets/croasan-bloom/dalgona-caliente.webp" },
        ],
      },
    ],
  },
  {
    id: "granizados-dbarrio",
    nombre: "Granizados D’Barrio",
    cat: "Granizados",
    tiempo: "Tiempo por confirmar",
    abierto: true,
    color: "#ec1682",
    desc: "Elige tu granizado con licor o sin alcohol. Precios por tamaño, sin domicilio.",
    logo: "assets/granizados-dbarrio/portada.webp",
    carta: [
      {
        sec: "Con licor",
        items: [
          { id: "gd-ahy-mango", n: "Ahy Mango", d: "Preparado con tequila.", p: 10000, opciones: [{ nombre: "Tamaño", opciones: [{ n: "8 oz" }, { n: "12 oz", precio: 3000 }, { n: "16 oz", precio: 7000 }] } ] },
          { id: "gd-terros-barrio", n: "Terros de Barrio", d: "Preparado con vodka.", p: 10000, opciones: [{ nombre: "Tamaño", opciones: [{ n: "8 oz" }, { n: "12 oz", precio: 3000 }, { n: "16 oz", precio: 7000 }] } ] },
          { id: "gd-beso-negro", n: "Beso Negro", d: "Con licor.", p: 10000, opciones: [{ nombre: "Tamaño", opciones: [{ n: "8 oz" }, { n: "12 oz", precio: 3000 }, { n: "16 oz", precio: 7000 }] } ] },
          { id: "gd-frutos-rojos", n: "Frutos Rojos", d: "Preparado con tequila.", p: 10000, opciones: [{ nombre: "Tamaño", opciones: [{ n: "8 oz" }, { n: "12 oz", precio: 3000 }, { n: "16 oz", precio: 7000 }] } ] },
          { id: "gd-smirnoff-lulo", n: "Smirnoff de Lulo", d: "Granizado con Smirnoff.", p: 10000, opciones: [{ nombre: "Tamaño", opciones: [{ n: "8 oz" }, { n: "12 oz", precio: 3000 }, { n: "16 oz", precio: 7000 }] } ] },
          { id: "gd-cremoso", n: "Cremoso", d: "Preparado con ron viejo de Caldas.", p: 10000, opciones: [{ nombre: "Tamaño", opciones: [{ n: "8 oz" }, { n: "12 oz", precio: 3000 }, { n: "16 oz", precio: 7000 }] } ] },
          { id: "gd-flow-barrio", n: "Flow de Barrio", d: "Preparado con aguardiente amarillo.", p: 10000, opciones: [{ nombre: "Tamaño", opciones: [{ n: "8 oz" }, { n: "12 oz", precio: 3000 }, { n: "16 oz", precio: 7000 }] } ] },
        ],
      },
      {
        sec: "Sin licor",
        items: [
          { id: "gd-fresa-maracuya", n: "Fresa Maracuyá", d: "Sin alcohol.", p: 10000, opciones: [{ nombre: "Tamaño", opciones: [{ n: "8 oz" }, { n: "12 oz", precio: 3000 }, { n: "16 oz", precio: 7000 }] } ] },
          { id: "gd-mango-biche", n: "Mango Biche", d: "Sin alcohol.", p: 10000, opciones: [{ nombre: "Tamaño", opciones: [{ n: "8 oz" }, { n: "12 oz", precio: 3000 }, { n: "16 oz", precio: 7000 }] } ] },
          { id: "gd-mora-azul", n: "Mora Azul", d: "Sin alcohol.", p: 10000, opciones: [{ nombre: "Tamaño", opciones: [{ n: "8 oz" }, { n: "12 oz", precio: 3000 }, { n: "16 oz", precio: 7000 }] } ] },
        ],
      },
    ],
  },
];
