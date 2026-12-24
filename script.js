var WHATSAPP="201279544201";
var cart=JSON.parse(localStorage.getItem('lamlam_cart')||'[]');
var currentCategory='الكل';
var searchWord='';

// منتجات تجريبية - هتظهر لو مفيش منتجات في الشيت
var demoProducts=[
{id:1,name:'سيارة سباق صغيرة',price:150,oldPrice:200,category:'سيارات',image:'',stock:10},
{id:2,name:'دبدوب كبير ناعم',price:250,oldPrice:0,category:'دباديب',image:'',stock:5},
{id:3,name:'لعبة تركيب مكعبات',price:180,oldPrice:220,category:'ذكاء',image:'',stock:8},
{id:4,name:'طقم رسم وألوان',price:120,oldPrice:0,category:'رسم',image:'',stock:15},
{id:5,name:'سيارةRemote Control',price:350,oldPrice:450,category:'سيارات',image:'',stock:3},
{id:6,name:'دبدوب صغير',price:100,oldPrice:0,category:'دباديب',image:'',stock:20},
{id:7,name:'لعبة تعليم الحروف',price:200,oldPrice:250,category:'تعليمية',image:'',stock:7},
{id:8,name:'طقم عجين تشكيل',price:80,oldPrice:0,category:'رسم',image:'',stock:12}
];

var allProducts=demoProducts;

// رابط Google Sheets
var SHEET_URL="https://docs.google.com/spreadsheets/d/1UHyxTTKjgcsRLuGt785ekHSt9FbvYOMgBpQmJRjw-ME/export?format=csv";

// قراءة CSV حتى لو فيه فواصل داخل أسماء المنتجات أو الروابط
function parseCSV(csv){
    var rows=[];
    var row=[];
    var value='';
    var insideQuotes=false;

    for(var i=0;i<csv.length;i++){
        var char=csv[i];

        if(char==='"'){
            if(insideQuotes && csv[i+1]==='"'){
                value+='"';
                i++;
            }else{
                insideQuotes=!insideQuotes;
            }
        }else if(char===',' && !insideQuotes){
            row.push(value.trim());
            value='';
        }else if((char==='\n'||char==='\r') && !insideQuotes){
            if(char==='\r' && csv[i+1]==='\n')i++;
            row.push(value.trim());

            if(row.some(function(v){return v!=='';})){
                rows.push(row);
            }

            row=[];
            value='';
        }else{
            value+=char;
        }
    }

    if(value!=='' || row.length>0){
        row.push(value.trim());
        if(row.some(function(v){return v!=='';})){
            rows.push(row);
        }
    }

    return rows;
}

// تحميل المنتجات من Google Sheets
async function loadProducts(){
    try{
        var response=await fetch(SHEET_URL);

        if(!response.ok){
            throw new Error("فشل تحميل المنتجات من الشيت");
        }

        var csv=await response.text();
        var rows=parseCSV(csv);

        if(rows.length<2){
            throw new Error("الشيت مفيهوش منتجات");
        }

        var headers=rows[0].map(function(h){
            return h.trim().replace(/^\uFEFF/,"");
        });

        var products=rows.slice(1).map(function(row){
            var product={};

            headers.forEach(function(header,index){
                product[header]=row[index]||'';
            });

            return {
                id:product.id,
                name:product.name,
                price:Number(product.price)||0,
                oldPrice:Number(product.oldPrice)||0,
                category:product.category,
                image:product.image,
                stock:Number(product.stock)||0
            };
        });

        var validProducts=products.filter(function(p){
            return p.id && p.name;
        });

        if(!validProducts.length){
            throw new Error("مفيش منتجات صالحة في الشيت");
        }

        allProducts=validProducts;
        console.log("تم تحميل المنتجات من Google Sheets:",allProducts);

    }catch(error){
        console.error("مشكلة في تحميل المنتجات:",error);
        allProducts=demoProducts;
        console.log("تم عرض المنتجات التجريبية بدل منتجات الشيت");
    }

    renderGrid();
}

var CATS=[
{name:'سيارات',icon:'🚗'},{name:'دباديب',icon:'🧸'},{name:'ذكاء',icon:'🧩'},
{name:'رسم',icon:'🎨'},{name:'صغار',icon:'🍼'},{name:'تعليمية',icon:'📚'},{name:'عروض',icon:'🔥'}
];

function renderCats(){
var html='<div class="cat '+(currentCategory==='الكل'?'active':'')+'" onclick="filterCat(\'الكل\')"><div class="cat-circle">🌟</div><span>الكل</span></div>';
CATS.forEach(function(c){html+='<div class="cat '+(currentCategory===c.name?'active':'')+'" onclick="filterCat(\''+c.name+'\')"><div class="cat-circle">'+c.icon+'</div><span>'+c.name+'</span></div>';});
document.getElementById('catsRow').innerHTML=html;
}

function filterCat(c){currentCategory=c;renderCats();renderGrid();document.getElementById('gridTitle').innerText=c==='الكل'?'الأكثر طلباً 🔥':'قسم: '+c;document.getElementById('products').scrollIntoView({behavior:'smooth'});}
function doSearch(){searchWord=document.getElementById('searchInput').value.trim();renderGrid();}

function renderGrid(){
var list=allProducts;
if(currentCategory!=='الكل'){if(currentCategory==='عروض'){list=list.filter(function(p){return p.oldPrice>0;});}else{list=list.filter(function(p){return p.category===currentCategory;});}}
if(searchWord){list=list.filter(function(p){return p.name.indexOf(searchWord)!==-1;});}
var el=document.getElementById('grid');
if(!list.length){el.innerHTML='<div class="empty-msg">😔 مفيش منتجات هنا حالياً</div>';return;}
var html='';
list.forEach(function(p){
var qty=getCartQty(p.id);var out=(p.stock>0&&p.stock<999&&qty>=p.stock);var off=p.oldPrice>0?Math.round((1-p.price/p.oldPrice)*100):0;
html+='<div class="card"><div class="card-img">';
if(p.image){html+='<img src="'+p.image+'" onerror="this.style.display=\'none\';this.parentElement.innerHTML=\'🎁\'">';}else{html+='🎁';}
if(off>0){html+='<span class="sale">خصم '+off+'%</span>';}
html+='<button class="fav"><i class="far fa-heart"></i></button></div><div class="card-body">';
html+='<h4>'+p.name+'</h4><div class="cat-name">'+p.category+'</div>';
html+='<div class="stars"><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star-half-alt"></i><span>(4.5)</span></div>';
html+='<div class="price-row"><div class="price">'+p.price+' جنيه'+(p.oldPrice>0?'<span class="old">'+p.oldPrice+'</span>':'')+'</div>';
html+='<button class="cart-add" onclick="addToCart(\''+p.id+'\')" '+(out?'disabled':'')+'><i class="fas '+(out?'fa-ban':'fa-cart-plus')+'"></i></button></div></div></div>';
});
el.innerHTML=html;
}

function getCartQty(id){for(var i=0;i<cart.length;i++){if(String(cart[i].id)===String(id))return cart[i].qty;}return 0;}
function addToCart(id){
var p=null;for(var i=0;i<allProducts.length;i++){if(String(allProducts[i].id)===String(id)){p=allProducts[i];break;}}
if(!p){showToast('⚠️ المنتج مش موجود');return;}
if(p.stock>0&&p.stock<999&&getCartQty(id)>=p.stock){showToast('⚠️ الكمية المتاحة انتهت');return;}
var found=false;for(var j=0;j<cart.length;j++){if(String(cart[j].id)===String(id)){cart[j].qty++;found=true;break;}}
if(!found){cart.push({id:p.id,name:p.name,price:p.price,qty:1});}
saveCart();showToast('✅ تمت الإضافة للسلة!');renderGrid();
}

function changeQty(id,d){for(var i=0;i<cart.length;i++){if(String(cart[i].id)===String(id)){cart[i].qty+=d;if(cart[i].qty<=0){cart.splice(i,1);}break;}}saveCart();renderCart();renderGrid();}
function saveCart(){localStorage.setItem('lamlam_cart',JSON.stringify(cart));var n=0;cart.forEach(function(i){n+=i.qty;});document.getElementById('cartCount').innerText=n;}
function openCart(){document.getElementById('cartModal').classList.add('active');renderCart();}
function closeCart(){document.getElementById('cartModal').classList.remove('active');}

function renderCart(){
var el=document.getElementById('cartItems');
if(!cart.length){el.innerHTML='<div class="m-empty"><i class="fas fa-shopping-basket"></i>السلة فاضية</div>';document.getElementById('cartTotal').style.display='none';document.getElementById('checkoutSection').style.display='none';return;}
var html='';cart.forEach(function(i){html+='<div class="ci"><div><h5>'+i.name+'</h5><div class="cip">'+i.price+' × '+i.qty+' = '+(i.price*i.qty)+' جنيه</div></div><div class="qc"><button onclick="changeQty(\''+i.id+'\',1)">+</button><span>'+i.qty+'</span><button onclick="changeQty(\''+i.id+'\',-1)">−</button></div></div>';});
el.innerHTML=html;var t=0;cart.forEach(function(i){t+=i.price*i.qty;});
document.getElementById('cartTotal').innerText='الإجمالي: '+t+' جنيه';document.getElementById('cartTotal').style.display='block';document.getElementById('checkoutSection').style.display='block';
}

function sendOrder(e){
e.preventDefault();
var name=document.getElementById('custName').value,phone=document.getElementById('custPhone').value,city=document.getElementById('custCity').value,addr=document.getElementById('custAddress').value,notes=document.getElementById('custNotes').value;
var total=0;cart.forEach(function(i){total+=i.price*i.qty;});
var num='LT-'+Date.now().toString().slice(-6);
var m='🛒 *طلب جديد - لملم وتوتة*%0A━━━━━━━━━━━━━━%0A🔢 رقم الطلب: '+num+'%0A👤 الاسم: '+name+'%0A📱 الموبايل: '+phone+'%0A🏙️ المدينة: '+city+'%0A📍 العنوان: '+addr+'%0A';
if(notes){m+='📝 ملاحظات: '+notes+'%0A';}
m+='━━━━━━━━━━━━━━%0A📦 *المنتجات:*%0A';
cart.forEach(function(i){m+='• '+i.name+' × '+i.qty+' = '+(i.price*i.qty)+' جنيه%0A';});
m+='━━━━━━━━━━━━━━%0A💰 *الإجمالي: '+total+' جنيه*%0A🚚 الشحن: يحدد لاحقاً%0A💵 الدفع عند الاستلام';
window.open('https://wa.me/'+WHATSAPP+'?text='+m,'_blank');
cart=[];saveCart();closeCart();showToast('✅ تم إرسال طلبك بنجاح!');
document.querySelectorAll('.fo input,.fo textarea').forEach(function(x){x.value='';});
return false;
}

function subscribe(e){e.preventDefault();showToast('✅ تم الاشتراك بنجاح!');return false;}
function showToast(m){var t=document.getElementById('toast');t.innerText=m;t.classList.add('show');setTimeout(function(){t.classList.remove('show');},2500);}

saveCart();
renderCats();
renderGrid();
loadProducts();
