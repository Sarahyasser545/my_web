
// =====================================
// متجر لملم وتوتة
// نظام المنتجات والسلة ومعرض 3 صور
// =====================================

var WHATSAPP = "201279544201";

var cart = [];

try {
    cart = JSON.parse(localStorage.getItem('lamlam_cart') || '[]');
    if (!Array.isArray(cart)) cart = [];
} catch(e) {
    cart = [];
}

var currentCategory = 'الكل';
var searchWord = '';
var galleryState = {};

// =====================================
// المنتجات التجريبية
// =====================================

var demoProducts = [
    {id:1,name:'سيارة سباق صغيرة',price:150,oldPrice:200,category:'سيارات',image1:'',image2:'',image3:'',stock:10},
    {id:2,name:'دبدوب كبير ناعم',price:250,oldPrice:0,category:'دباديب',image1:'',image2:'',image3:'',stock:5},
    {id:3,name:'لعبة تركيب مكعبات',price:180,oldPrice:220,category:'ذكاء',image1:'',image2:'',image3:'',stock:8},
    {id:4,name:'طقم رسم وألوان',price:120,oldPrice:0,category:'رسم',image1:'',image2:'',image3:'',stock:15},
    {id:5,name:'سيارة تحكم عن بعد',price:350,oldPrice:450,category:'سيارات',image1:'',image2:'',image3:'',stock:3},
    {id:6,name:'دبدوب صغير',price:100,oldPrice:0,category:'دباديب',image1:'',image2:'',image3:'',stock:20},
    {id:7,name:'لعبة تعليم الحروف',price:200,oldPrice:250,category:'تعليمية',image1:'',image2:'',image3:'',stock:7},
    {id:8,name:'طقم عجين تشكيل',price:80,oldPrice:0,category:'رسم',image1:'',image2:'',image3:'',stock:12}
];

var allProducts = demoProducts;

// رابط Google Sheets
var SHEET_URL = "https://docs.google.com/spreadsheets/d/1UHyxTTKjgcsRLuGt785ekHSt9FbvYOMgBpQmJRjw-ME/export?format=csv";


// =====================================
// قراءة بيانات Google Sheets
// =====================================

function parseCSV(csv) {
    var rows = [];
    var row = [];
    var value = '';
    var insideQuotes = false;

    for (var i = 0; i < csv.length; i++) {
        var char = csv[i];

        if (char === '"') {
            if (insideQuotes && csv[i + 1] === '"') {
                value += '"';
                i++;
            } else {
                insideQuotes = !insideQuotes;
            }
        } else if (char === ',' && !insideQuotes) {
            row.push(value.trim());
            value = '';
        } else if ((char === '\n' || char === '\r') && !insideQuotes) {
            if (char === '\r' && csv[i + 1] === '\n') i++;

            row.push(value.trim());

            if (row.some(function(v) {
                return v !== '';
            })) {
                rows.push(row);
            }

            row = [];
            value = '';
        } else {
            value += char;
        }
    }

    if (value !== '' || row.length > 0) {
        row.push(value.trim());

        if (row.some(function(v) {
            return v !== '';
        })) {
            rows.push(row);
        }
    }

    return rows;
}


// =====================================
// استخراج صور المنتج الثلاث
// =====================================

function getProductImages(product) {

    var images = [
        product.image1,
        product.image2,
        product.image3
    ];

    // دعم عمود الصورة القديم
    if (!images.some(Boolean) && product.image) {
        images = String(product.image).split('|');
    }

    return images.filter(function(img) {
        return img && String(img).trim() !== '';
    });
}


// =====================================
// تحميل المنتجات من Google Sheets
// =====================================

async function loadProducts() {

    try {
        var response = await fetch(SHEET_URL);

        if (!response.ok) {
            throw new Error("فشل تحميل المنتجات");
        }

        var csv = await response.text();
        var rows = parseCSV(csv);

        if (rows.length < 2) {
            throw new Error("الشيت فارغ");
        }

        var headers = rows[0].map(function(h) {
            return h.trim().replace(/^\uFEFF/, '');
        });

        var products = rows.slice(1).map(function(row) {

            var product = {};

            headers.forEach(function(header, index) {
                product[header] = row[index] || '';
            });

            return {
                id: product.id,
                name: product.name,
                price: Number(product.price) || 0,
                oldPrice: Number(product.oldPrice) || 0,
                category: product.category,
                image: product.image || '',
                image1: product.image1 || '',
                image2: product.image2 || '',
                image3: product.image3 || '',
                stock: Number(product.stock) || 0
            };
        });

        var validProducts = products.filter(function(p) {
            return p.id && p.name;
        });

        if (!validProducts.length) {
            throw new Error("لا توجد منتجات صالحة");
        }

        allProducts = validProducts;

        console.log("تم تحميل المنتجات بنجاح", allProducts);

    } catch(error) {

        console.error("مشكلة تحميل المنتجات:", error);

        allProducts = demoProducts;
    }

    renderGrid();
}


// =====================================
// أقسام المتجر
// =====================================

var CATS = [
    {name:'سيارات',icon:'fa-car-side'},
    {name:'دباديب',icon:'fa-paw'},
    {name:'ذكاء',icon:'fa-puzzle-piece'},
    {name:'رسم',icon:'fa-palette'},
    {name:'صغار',icon:'fa-baby'},
    {name:'تعليمية',icon:'fa-book-open'},
    {name:'عروض',icon:'fa-tags'}
];

function renderCats() {

    var html = '';

    html += '<div class="cat ' +
        (currentCategory === 'الكل' ? 'active' : '') +
        '" onclick="filterCat(\'الكل\')">' +
        '<div class="cat-circle"><i class="fas fa-shapes"></i></div>' +
        '<span>الكل</span></div>';

    CATS.forEach(function(c) {

        html += '<div class="cat ' +
            (currentCategory === c.name ? 'active' : '') +
            '" onclick="filterCat(\'' + c.name + '\')">' +
            '<div class="cat-circle"><i class="fas ' + c.icon + '"></i></div>' +
            '<span>' + c.name + '</span></div>';

    });

    document.getElementById('catsRow').innerHTML = html;
}


function filterCat(category) {

    currentCategory = category;

    renderCats();
    renderGrid();

    document.getElementById('gridTitle').innerText =
        category === 'الكل' ? 'الأكثر طلباً' : 'قسم: ' + category;

    document.getElementById('products')
        .scrollIntoView({behavior:'smooth'});
}


function doSearch() {

    searchWord = document.getElementById('searchInput')
        .value.trim();

    renderGrid();
}


// =====================================
// التنقل بين صور المنتج
// =====================================

function changeProductImage(index, direction) {

    var product = window.currentProductList[index];

    if (!product) return;

    var images = getProductImages(product);

    if (images.length <= 1) return;

    var current = galleryState[index] || 0;

    current = (current + direction + images.length) % images.length;

    galleryState[index] = current;

    updateGallery(index, current, images);
}


function selectProductImage(index, imageIndex) {

    var product = window.currentProductList[index];

    if (!product) return;

    var images = getProductImages(product);

    if (!images[imageIndex]) return;

    galleryState[index] = imageIndex;

    updateGallery(index, imageIndex, images);
}


function updateGallery(index, imageIndex, images) {

    var image = document.getElementById('product-image-' + index);

    if (image) {
        image.style.display = 'block';
        image.src = images[imageIndex];
    }

    var dots = document.querySelectorAll(
        '#gallery-dots-' + index + ' span'
    );

    dots.forEach(function(dot, i) {
        dot.classList.toggle('active', i === imageIndex);
    });
}


// =====================================
// عرض المنتجات
// =====================================

function renderGrid() {

    var list = allProducts;

    if (currentCategory !== 'الكل') {

        if (currentCategory === 'عروض') {
            list = list.filter(function(p) {
                return p.oldPrice > 0;
            });
        } else {
            list = list.filter(function(p) {
                return p.category === currentCategory;
            });
        }
    }

    if (searchWord) {
        list = list.filter(function(p) {
            return String(p.name).toLowerCase()
                .includes(searchWord.toLowerCase());
        });
    }

    var el = document.getElementById('grid');

    if (!list.length) {
        el.innerHTML =
            '<div class="empty-msg">' +
            '<i class="fas fa-box-open"></i>' +
            '<p>مفيش منتجات هنا حالياً</p></div>';
        return;
    }

    window.currentProductList = list;
    galleryState = {};

    var html = '';

    list.forEach(function(p, index) {

        var qty = getCartQty(p.id);

        var out = (
            p.stock > 0 &&
            p.stock < 999 &&
            qty >= p.stock
        );

        var off = p.oldPrice > 0
            ? Math.round((1 - p.price / p.oldPrice) * 100)
            : 0;

        var images = getProductImages(p);

        html += '<div class="card">';
        html += '<div class="card-img">';

        // صور المنتج
        if (images.length > 0) {

            html += '<img id="product-image-' + index +
                '" src="' + images[0] +
                '" alt="' + p.name +
                '" loading="lazy" ' +
                'onerror="this.style.display=\'none\';' +
                'this.nextElementSibling.style.display=\'flex\'">';

            html += '<div class="image-placeholder" style="display:none">' +
                '<i class="fas fa-image"></i></div>';

        } else {

            html += '<div class="image-placeholder">' +
                '<i class="fas fa-gift"></i></div>';
        }

        // أسهم التنقل
        if (images.length > 1) {

            html += '<button class="gallery-arrow gallery-next" ' +
                'onclick="changeProductImage(' + index + ',1)">' +
                '<i class="fas fa-chevron-left"></i></button>';

            html += '<button class="gallery-arrow gallery-prev" ' +
                'onclick="changeProductImage(' + index + ',-1)">' +
                '<i class="fas fa-chevron-right"></i></button>';

            html += '<div class="gallery-dots" id="gallery-dots-' +
                index + '">';

            images.forEach(function(img, i) {
                html += '<span class="' +
                    (i === 0 ? 'active' : '') +
                    '" onclick="selectProductImage(' +
                    index + ',' + i + ')"></span>';
            });

            html += '</div>';
        }

        if (off > 0) {
            html += '<span class="sale">خصم ' + off + '%</span>';
        }

        html += '<button class="fav" onclick="showToast(\'المفضلة قريباً\')">' +
            '<i class="far fa-heart"></i></button>';

        html += '</div>';

        // تفاصيل المنتج
        html += '<div class="card-body">';

        html += '<h4>' + p.name + '</h4>';

        html += '<div class="cat-name">' +
            (p.category || '') + '</div>';

        html += '<div class="stars">' +
            '<i class="fas fa-star"></i>' +
            '<i class="fas fa-star"></i>' +
            '<i class="fas fa-star"></i>' +
            '<i class="fas fa-star"></i>' +
            '<i class="fas fa-star-half-alt"></i>' +
            '</div>';

        html += '<div class="price-row">';

        html += '<div class="price">' + p.price + ' جنيه';

        if (p.oldPrice > 0) {
            html += '<span class="old">' + p.oldPrice + '</span>';
        }

        html += '</div>';

        html += '<button class="cart-add" onclick="addToCart(\'' +
            p.id + '\')" ' + (out ? 'disabled' : '') + '>';

        html += '<i class="fas ' +
            (out ? 'fa-ban' : 'fa-cart-plus') +
            '"></i></button>';

        html += '</div></div></div>';
    });

    el.innerHTML = html;
}


// =====================================
// السلة
// =====================================

function getCartQty(id) {

    for (var i = 0; i < cart.length; i++) {
        if (String(cart[i].id) === String(id)) {
            return cart[i].qty;
        }
    }

    return 0;
}


function addToCart(id) {

    var p = null;

    for (var i = 0; i < allProducts.length; i++) {
        if (String(allProducts[i].id) === String(id)) {
            p = allProducts[i];
            break;
        }
    }

    if (!p) {
        showToast('المنتج مش موجود');
        return;
    }

    if (p.stock > 0 && p.stock < 999 &&
        getCartQty(id) >= p.stock) {
        showToast('الكمية المتاحة انتهت');
        return;
    }

    var found = false;

    for (var j = 0; j < cart.length; j++) {
        if (String(cart[j].id) === String(id)) {
            cart[j].qty++;
            found = true;
            break;
        }
    }

    if (!found) {
        cart.push({
            id:p.id,
            name:p.name,
            price:p.price,
            qty:1
        });
    }

    saveCart();
    showToast('تمت الإضافة للسلة بنجاح');
    renderGrid();
}


function changeQty(id, direction) {

    for (var i = 0; i < cart.length; i++) {

        if (String(cart[i].id) === String(id)) {

            cart[i].qty += direction;

            if (cart[i].qty <= 0) {
                cart.splice(i, 1);
            }

            break;
        }
    }

    saveCart();
    renderCart();
    renderGrid();
}


function saveCart() {

    localStorage.setItem('lamlam_cart', JSON.stringify(cart));

    var count = 0;

    cart.forEach(function(item) {
        count += item.qty;
    });

    document.getElementById('cartCount').innerText = count;
}


function openCart() {
    document.getElementById('cartModal').classList.add('active');
    renderCart();
}


function closeCart() {
    document.getElementById('cartModal').classList.remove('active');
}


function renderCart() {

    var el = document.getElementById('cartItems');

    if (!cart.length) {

        el.innerHTML =
            '<div class="m-empty">' +
            '<i class="fas fa-shopping-basket"></i>' +
            '<p>السلة فاضية</p></div>';

        document.getElementById('cartTotal').style.display = 'none';
        document.getElementById('checkoutSection').style.display = 'none';

        return;
    }

    var html = '';

    cart.forEach(function(item) {

        html += '<div class="ci"><div>' +
            '<h5>' + item.name + '</h5>' +
            '<div class="cip">' + item.price +
            ' × ' + item.qty + ' = ' +
            (item.price * item.qty) + ' جنيه</div></div>';

        html += '<div class="qc">' +
            '<button onclick="changeQty(\'' + item.id + '\',1)">+</button>' +
            '<span>' + item.qty + '</span>' +
            '<button onclick="changeQty(\'' + item.id + '\',-1)">−</button>' +
            '</div></div>';
    });

    el.innerHTML = html;

    var total = 0;

    cart.forEach(function(item) {
        total += item.price * item.qty;
    });

    document.getElementById('cartTotal').innerText =
        'الإجمالي: ' + total + ' جنيه';

    document.getElementById('cartTotal').style.display = 'block';
    document.getElementById('checkoutSection').style.display = 'block';
}


// =====================================
// إرسال الطلب عبر واتساب
// =====================================

function sendOrder(e) {

    e.preventDefault();

    if (!cart.length) {
        showToast('السلة فاضية');
        return false;
    }

    var name = document.getElementById('custName').value;
    var phone = document.getElementById('custPhone').value;
    var city = document.getElementById('custCity').value;
    var address = document.getElementById('custAddress').value;
    var notes = document.getElementById('custNotes').value;

    var total = 0;

    cart.forEach(function(item) {
        total += item.price * item.qty;
    });

    var orderNumber = 'LT-' + Date.now().toString().slice(-6);

    var message =
        '*طلب جديد - لملم وتوتة*' +
        '\nرقم الطلب: ' + orderNumber +
        '\nالاسم: ' + name +
        '\nالموبايل: ' + phone +
        '\nالمدينة: ' + city +
        '\nالعنوان: ' + address;

    if (notes) {
        message += '\nملاحظات: ' + notes;
    }

    message += '\n\n*المنتجات:*';

    cart.forEach(function(item) {
        message += '\n' + item.name +
            ' × ' + item.qty +
            ' = ' + (item.price * item.qty) + ' جنيه';
    });

    message += '\n\n*الإجمالي: ' + total + ' جنيه*';
    message += '\nالشحن: يحدد لاحقاً';
    message += '\nالدفع عند الاستلام';

    var url = 'https://wa.me/' + WHATSAPP +
        '?text=' + encodeURIComponent(message);

    window.open(url, '_blank');

    cart = [];

    saveCart();
    closeCart();

    showToast('تم تجهيز طلبك');

    document.querySelectorAll('.fo input,.fo textarea')
        .forEach(function(field) {
            field.value = '';
        });

    return false;
}


// =====================================
// الاشتراك والتنبيهات
// =====================================

function subscribe(e) {
    e.preventDefault();
    showToast('تم الاشتراك بنجاح');
    return false;
}


function showToast(message) {

    var toast = document.getElementById('toast');

    toast.innerText = message;
    toast.classList.add('show');

    setTimeout(function() {
        toast.classList.remove('show');
    }, 2500);
}


// =====================================
// تشغيل المتجر
// =====================================

saveCart();
renderCats();
renderGrid();
loadProducts();
