/* ─────────────────────────────────────────────────────────────
   Berrymoon — menu data
   All prices are in thousands of VND (35 = 35.000đ).

   Item fields:
     id       unique, never reuse (saved carts refer to it)
     name     display name
     prices   { S, L } for two sizes, or { one } for a single price
     stars    0–2 (★ recommended)
     options  option groups the customer can pick (see optionGroups)
     variant  a required choice, e.g. flavour
     soldOut  true to show the item but stop orders
   ───────────────────────────────────────────────────────────── */
(function () {
  const DRINK = ['sugar', 'ice'];
  const MILK_DRINK = ['milk', 'sugar', 'ice', 'addons', 'toppings'];

  window.BM_MENU = {
    sizes: { S: 'Small', L: 'Large', one: 'Regular' },

    optionGroups: {
      milk: {
        title: 'Milk', type: 'single', default: 'dalat',
        options: [
          { id: 'dalat', name: 'Dalatmilk', price: 0 },
          { id: 'oat',   name: 'Oatside', price: 0 },
          { id: 'mix',   name: 'Mix Dalat-Oat', price: 0 },
          { id: 'meiji', name: 'Sữa Meiji', price: { S: 3, L: 5, one: 5 } },
        ],
      },
      sugar: {
        title: 'Sweetness', type: 'single', default: 's100',
        options: [
          { id: 's100', name: '100% sugar', price: 0 },
          { id: 's70',  name: '70% sugar', price: 0 },
          { id: 's50',  name: '50% sugar', price: 0 },
          { id: 's30',  name: '30% sugar', price: 0 },
          { id: 's0',   name: 'No sugar', price: 0 },
        ],
      },
      ice: {
        title: 'Ice', type: 'single', default: 'normal',
        options: [
          { id: 'normal', name: 'Normal ice', price: 0 },
          { id: 'less',   name: 'Less ice', price: 0 },
          { id: 'none',   name: 'No ice', price: 0 },
        ],
      },
      addons: {
        title: 'Add-ons', type: 'multi',
        options: [
          { id: 'extra-matcha', name: 'Matcha Thêm', price: 5 },
          { id: 'coldwhisk',    name: 'Coldwhisk', price: 3 },
          { id: 'mut-dau',      name: 'Mứt Dâu Thêm', price: 5 },
          { id: 'mut-xoai',     name: 'Mứt Xoài Thêm', price: 5 },
          { id: 'caramel',      name: 'Caramel', price: 5 },
          { id: 'earl-grey',    name: 'Earl Grey Syrup', price: 3 },
          { id: 'vanilla',      name: 'Vanilla Syrup', price: 3 },
        ],
      },
      toppings: {
        title: 'Toppings', type: 'multi',
        options: [
          { id: 'kem-matcha',    name: 'Kem Matcha (viên)', price: 35 },
          { id: 'kem-macchiato', name: 'Kem Macchiato', price: 5 },
          { id: 'kem-misu',      name: 'Kem Misu', price: 10 },
          { id: 'kem-kinako',    name: 'Kem Kinako', price: 5 },
          { id: 'tau-hu',        name: 'Tàu Hũ', price: 5 },
          { id: 'tc-den',        name: 'Trân Châu Đen', price: 5 },
          { id: 'tc-trang',      name: 'Trân Châu Trắng', price: 5 },
        ],
      },
    },

    /* Drinks, shown as tabs in the "Crafted Drinks" section */
    drinkTabs: [
      {
        id: 'matcha-drinks', tab: 'Matcha',
        categories: [
          {
            title: 'Matcha', note: 'Prices shown: small · large · ★ Recommended',
            items: [
              { id: 'matcha-latte', name: 'Matcha Latte', prices: { S: 35, L: 45 }, options: MILK_DRINK },
              { id: 'matcha-macchiato', name: 'Matcha Macchiato', prices: { S: 38, L: 48 }, options: MILK_DRINK },
              { id: 'matcha-sua-gau', name: 'Matcha Sữa Gấu', prices: { S: 38, L: 48 }, options: MILK_DRINK },
              { id: 'matcha-fruit', name: 'Matcha Dâu / Xoài / Dưa Lưới', prices: { S: 38, L: 50 }, options: MILK_DRINK,
                variant: { title: 'Flavour', options: ['Dâu', 'Xoài', 'Dưa Lưới'] } },
              { id: 'matcha-dua', name: 'Matcha Dừa', prices: { S: 38, L: 53 }, options: MILK_DRINK },
              { id: 'matcha-ca-phe', name: 'Matcha Cà Phê', prices: { S: 38, L: 48 }, options: MILK_DRINK },
              { id: 'triple-matcha', name: 'Triple Matcha', stars: 1, prices: { S: 45, L: 55 }, options: MILK_DRINK },
              { id: 'matcha-misu', name: 'Matcha Misu', stars: 1, prices: { S: 49, L: 59 }, options: MILK_DRINK },
              { id: 'matcha-lai-cloud', name: 'Matcha Lài Cloud', stars: 2, prices: { S: 40, L: 53 }, options: MILK_DRINK },
              { id: 'matcha-banh-chuoi', name: 'Matcha Bánh Chuối', prices: { L: 65 }, options: MILK_DRINK },
              { id: 'yuzu-matcha', name: 'Yuzu Matcha', prices: { L: 55 }, options: MILK_DRINK },
              { id: 'matcha-tau-hu', name: 'Matcha Tàu Hũ', stars: 1, prices: { S: 40, L: 50 }, options: MILK_DRINK },
            ],
          },
          {
            title: 'Đá Xay (Blended)',
            items: [
              { id: 'matcha-da-xay', name: 'Matcha Đá Xay', stars: 2, prices: { one: 53 }, options: ['milk', 'sugar', 'addons', 'toppings'] },
              { id: 'cookie-n-cream', name: 'Cookie N Cream', stars: 1, prices: { one: 45 }, options: ['sugar', 'addons', 'toppings'] },
            ],
          },
        ],
      },
      {
        id: 'houjicha', tab: 'Houjicha',
        categories: [
          {
            title: 'Houjicha', note: 'Prices shown: small · large',
            items: [
              { id: 'houjicha-latte', name: 'Houjicha Latte', stars: 1, prices: { S: 35, L: 45 }, options: MILK_DRINK },
              { id: 'houjicha-macchiato', name: 'Houjicha Macchiato', prices: { S: 38, L: 48 }, options: MILK_DRINK },
              { id: 'houjicha-sua-gau', name: 'Houjicha Sữa Gấu', prices: { S: 38, L: 48 }, options: MILK_DRINK },
              { id: 'houjicha-dau', name: 'Houjicha Dâu', prices: { S: 38, L: 50 }, options: MILK_DRINK },
              { id: 'houjicha-dua', name: 'Houjicha Dừa', stars: 1, prices: { S: 38, L: 53 }, options: MILK_DRINK },
            ],
          },
        ],
      },
      {
        id: 'coffee', tab: 'Cà Phê',
        categories: [
          {
            title: 'Cà Phê (Coffee)',
            items: [
              { id: 'den-da', name: 'Đen Đá (Black Iced)', prices: { one: 15 }, options: DRINK },
              { id: 'sua-da', name: 'Sữa Đá', stars: 1, prices: { one: 18 }, options: DRINK },
              { id: 'bac-xiu', name: 'Bạc Xỉu', stars: 1, prices: { one: 20 }, options: DRINK },
              { id: 'cf-macchiato', name: 'Cà Phê Macchiato', prices: { one: 25 }, options: [...DRINK, 'addons'] },
              { id: 'cf-sua-gau', name: 'Cà Phê Sữa Gấu', stars: 1, prices: { one: 38 }, options: [...DRINK, 'addons'] },
              { id: 'cf-caramel', name: 'Cà Phê Caramel', stars: 2, prices: { one: 32 }, options: [...DRINK, 'addons'] },
              { id: 'cf-latte', name: 'Cà Phê Latte', prices: { one: 25 }, options: ['milk', ...DRINK, 'addons'] },
              { id: 'americano-coldbrew', name: 'Americano / Coldbrew', prices: { one: 20 }, options: DRINK,
                variant: { title: 'Choose', options: ['Americano', 'Coldbrew'] } },
              { id: 'coldbrew-oi', name: 'Coldbrew Ổi', stars: 2, prices: { one: 35 }, options: DRINK },
            ],
          },
        ],
      },
      {
        id: 'tea', tab: 'Trà & Cacao',
        categories: [
          {
            title: 'Trà Trái Cây (Fruit Tea)',
            items: [
              { id: 'tra-dau', name: 'Trà Dâu', prices: { one: 35 }, options: [...DRINK, 'toppings'] },
              { id: 'tra-tac-thanh-yen', name: 'Trà Tắc Thanh Yên', prices: { one: 30 }, options: [...DRINK, 'toppings'] },
              { id: 'tra-dua-hau', name: 'Trà Dưa Hấu', stars: 1, prices: { one: 40 }, options: [...DRINK, 'toppings'] },
            ],
          },
          {
            title: 'Trà Sữa', subtitle: '(includes black tapioca pearls)',
            items: [
              { id: 'ts-thai-do', name: 'Trà Sữa Thái Đỏ', prices: { one: 30 }, options: [...DRINK, 'toppings'] },
              { id: 'thai-do-macchiato', name: 'Thái Đỏ Macchiato', prices: { one: 35 }, options: [...DRINK, 'toppings'] },
              { id: 'ts-oolong', name: 'Trà Sữa Oolong', prices: { one: 30 }, options: [...DRINK, 'toppings'] },
              { id: 'ts-lai', name: 'Trà Sữa Lài', stars: 2, prices: { one: 30 }, options: [...DRINK, 'toppings'] },
              { id: 'hong-tra-sua', name: 'Hồng Trà Sữa', stars: 1, prices: { one: 30 }, options: [...DRINK, 'toppings'] },
            ],
          },
          {
            title: 'Cacao',
            items: [
              { id: 'cacao-latte', name: 'Cacao Latte', stars: 1, prices: { S: 25, L: 35 }, options: MILK_DRINK },
              { id: 'cacao-sua-gau', name: 'Cacao Sữa Gấu', prices: { S: 30, L: 40 }, options: MILK_DRINK },
            ],
          },
        ],
      },
      {
        id: 'premium', tab: 'Premium Matcha',
        categories: [
          {
            title: 'Premium Matcha', note: 'Prices shown: small · large',
            items: [
              { id: 'premium-nguyet', name: 'Matcha Nguyệt', prices: { S: 42, L: 63 }, options: MILK_DRINK },
              { id: 'premium-phong', name: 'Matcha Phong', prices: { S: 43, L: 65 }, options: MILK_DRINK },
              { id: 'premium-hoa', name: 'Matcha Hoa', prices: { S: 49, L: 73 }, options: MILK_DRINK },
              { id: 'premium-sasae', name: 'Matcha Sasae', prices: { S: 49, L: 73 }, options: MILK_DRINK },
            ],
          },
        ],
      },
      {
        id: 'signature', tab: 'Signature', layout: 'cards',
        intro: "Berrymoon's most celebrated creations — each drink a small work of art.",
        categories: [
          {
            items: [
              { id: 'berrymoon-a-plus', name: 'Berrymoon A+', emoji: '🍵', prices: { S: 35, L: 45 }, options: MILK_DRINK,
                desc: 'Matcha · Sweetened milk · Fresh milk of choice' },
              { ref: 'matcha-banh-chuoi', label: 'Bánh Chuối', emoji: '🍌', desc: 'Matcha · Fresh milk · Sweetened milk · Banana pudding cake' },
              { ref: 'triple-matcha', emoji: '✨', desc: 'Matcha · Fresh milk · Sweetened milk · Jelly · Matcha macchiato' },
              { ref: 'matcha-misu', emoji: '🍦', desc: 'Matcha · Sweetened milk · Misu cream · Fresh milk of choice' },
              { ref: 'matcha-lai-cloud', label: 'Lài Cloud', emoji: '☁️', desc: 'Matcha cloud cream · Jasmine milk' },
              { ref: 'matcha-da-xay', emoji: '🧊', desc: 'Matcha coldwhisked · Fresh milk · Macchiato cream · Secret ingredient' },
            ],
          },
        ],
      },
    ],

    /* Food, shown as cards in the "Brunch Bites" section */
    brunch: [
      {
        title: 'Danish',
        items: [
          { id: 'peach-danish', name: 'Peach Danish', emoji: '🥐', prices: { one: 35 } },
          { id: 'bacon-sausage', name: 'Bacon Sausage', emoji: '🥓', prices: { one: 38 } },
        ],
      },
      {
        title: 'Croissant',
        items: [
          { id: 'plain-croissant', name: 'Plain Croissant', emoji: '🥐', prices: { one: 25 } },
          { id: 'pho-mai-bo-toi', name: 'Phô Mai Bơ Tỏi', emoji: '🧀', prices: { one: 35 } },
          { id: 'hanh-nhan', name: 'Hạnh Nhân', emoji: '🌰', prices: { one: 35 } },
        ],
      },
      {
        title: 'Others',
        items: [
          { id: 'bowtie', name: 'Bowtie', emoji: '🎀', prices: { one: 35 } },
          { id: 'pain-au-choco', name: 'Pain Au Choco', emoji: '🍫', prices: { one: 35 } },
        ],
      },
    ],
  };
})();
