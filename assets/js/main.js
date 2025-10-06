const pantalla = document.querySelector("#pantalla");
const formulario = document.querySelector("#calculadora");
const botonIgual = document.querySelector("#igual");

let operandoAnterior = null;          
let operacionPendiente = null;        
let debeSobrescribirPantalla = true;  // Si true, el siguiente dígito reemplaza la pantalla (para poder usar números negativos si false)

function mostrarEnPantalla(valor) {pantalla.value = String(valor)};
function leerPantalla() {return pantalla.value};

function limpiarNumero(texto) {
  let numero = String(texto).replace(",", ".").trim();
  let signo = numero.startsWith("-") ? "-" : "";

  if (signo) numero = numero.slice(1);

  if (!numero.includes(".")) numero = numero.replace(/^0+(?!$)/, "");
  else {
    let [parteEntera, parteDecimal = ""] = numero.split(".");
    parteEntera = (parteEntera.replace(/^0+(?!$)/, "") || "0");
    parteDecimal = parteDecimal.replace(/0+$/, "");
    numero = parteDecimal ? (`${parteEntera}.${parteDecimal}`) : parteEntera;
  }
  if (numero === "" || numero === "0") return "0";
  return `${signo}${numero}`;
}

function descomponerNumero(cadena) {
  let numero = limpiarNumero(cadena);
  let signo = 1;

  if (numero.startsWith("-")) { 
    signo = -1; 
    numero = numero.slice(1); 
  }
  const [parteEntera, parteDecimal = ""] = numero.split(".");
  const digitos = (parteEntera + parteDecimal).replace(/^0+(?!$)/, "") || "0";
  return {signo, digitos, decimales: parteDecimal.length};
}

function sumar(a, b)  {return limpiarNumero((parseFloat(a) + parseFloat(b)).toFixed(12))};

function restar(a, b) {return limpiarNumero((parseFloat(a) - parseFloat(b)).toFixed(12))};


function multiplicarEnteros(a, b) {
  let x = Math.abs(a), y = Math.abs(b), resultado = 0;
  for (let i = 0; i < y; i++) resultado += x;
  return resultado;
}

function multiplicarConDecimales(a, b) {
  const A = descomponerNumero(a), B = descomponerNumero(b);

  if (A.digitos === "0" || B.digitos === "0") return "0";

  const negativo = (A.signo !== B.signo);
  let producto = multiplicarEnteros(parseInt(A.digitos, 10), parseInt(B.digitos, 10));
  let numero = String(producto);

  const decs = A.decimales + B.decimales;
  if (decs > 0) {
    if (numero.length <= decs) numero = "0".repeat(decs - numero.length + 1) + numero;
    const posicionPunto = numero.length - decs;
    numero = `${numero.slice(0, posicionPunto)}.${numero.slice(posicionPunto)}`;
  }

  numero = limpiarNumero(numero);
  return (negativo && numero !== "0") ? `-${numero}` : numero;
}

function dividirEntero(numerador, denominador, decimales) {
  if (denominador === 0) throw new Error("Divisor 0");

  let qEntero = 0;

  while (numerador >= denominador) { 
    numerador -= denominador; 
    qEntero += 1; 
  }

  let resto = numerador, qDecimal = "";

  for (let i = 0; i < decimales; i++) {
    resto = Number(String(resto) + "0");
    let d = 0;
    while (resto >= denominador) {
      resto -= denominador; 
      d++;
    };
    qDecimal += String(d);
    if (resto === 0) break;
  }
  return { qEntero: String(qEntero), qDecimal };
}

function desplazarPuntoDecimal(entera, decimal, desplazamientoPunto) {
  if (desplazamientoPunto > 0) {
    if (decimal.length < desplazamientoPunto) return entera + decimal + "0".repeat(desplazamientoPunto - decimal.length);
    const e = entera + decimal.slice(0, desplazamientoPunto);
    const d = decimal.slice(desplazamientoPunto);
    return d ? e + "." + d : e;
  } else if (desplazamientoPunto < 0) {
    const izq = -desplazamientoPunto;
    const todos = (entera + decimal).padStart(entera.length + izq, "0");
    const pos = todos.length - izq;
    const e = todos.slice(0, pos) || "0";
    const d = todos.slice(pos);
    return `${e}.${d}`;
  }
  return (decimal) ? `${entera}.${decimal}` : entera;
}

function dividirComoTexto(a, b, precision = 10) {
  const A = descomponerNumero(a), B = descomponerNumero(b);
  if (B.digitos === "0") throw new Error("No se puede dividir entre 0");
  if (A.digitos === "0") return "0";
  const negativo = (A.signo !== B.signo);

  const { qEntero, qDecimal } = dividirEntero(parseInt(A.digitos, 10), parseInt(B.digitos, 10), precision + 4);
  const desplazamientoPunto = B.decimales - A.decimales;
  let numero = limpiarNumero(desplazarPuntoDecimal(qEntero, qDecimal, desplazamientoPunto));
  return (negativo && numero !== "0") ? `-${numero}` : numero;
}

function truncarComoTexto(numero) {
  const texto = String(numero);
  if (texto.startsWith("-")) return "-" + (texto.split(".")[0].slice(1) || "0");
  return texto.split(".")[0] || "0";
}

function modulo(a, b) {
  const x = parseFloat(a);
  const y = parseFloat(b);
  if (y === 0) throw new Error("No hay resto con divisor 0");
  const resultado = x % y;                     
  return limpiarNumero(resultado.toFixed(12)); 
}

function raizCuadrada(num) {
  const x = parseFloat(num);
  if (x < 0) throw new Error("Raíz negativa");
  return limpiarNumero(Math.sqrt(x).toFixed(12));
}

function potencia(base, exp) {
  return limpiarNumero(Math.pow(parseFloat(base), parseFloat(exp)).toFixed(12));
}


formulario.addEventListener("click", (e) => {
  const boton = e.target.closest("button");
  if (!boton) return;

  const digito = boton.getAttribute("data-digito");
  const operacion = boton.getAttribute("data-operacion");

  if (digito !== null) {
    if (digito === ".") {
      if (debeSobrescribirPantalla) { 
        mostrarEnPantalla("0."); 
        debeSobrescribirPantalla = false; 
      }
      else if (!leerPantalla().includes(".")) mostrarEnPantalla(leerPantalla() + ".");
      return;
    }

    if (debeSobrescribirPantalla || leerPantalla() === "0" || leerPantalla() === "-") {
      mostrarEnPantalla(leerPantalla() === "-" ? "-" + digito : digito);
      debeSobrescribirPantalla = false;
    } else {
      mostrarEnPantalla(leerPantalla() + digito);
    }
    return;
  }

  if (operacion === "limpiar") {
    operandoAnterior = null; 
    operacionPendiente = null;
    mostrarEnPantalla("0"); 
    debeSobrescribirPantalla = true; 
    return;
  }

  if (operacion === "raiz") {
    try {mostrarEnPantalla(raizCuadrada(leerPantalla()))}
    catch {mostrarEnPantalla("Error")}
    debeSobrescribirPantalla = true; 
    return;
  }

  const esperandoSegundo = operacionPendiente !== null && debeSobrescribirPantalla;
  const alInicio = operacionPendiente === null && (debeSobrescribirPantalla || leerPantalla() === "0");

  if (operacion === "restar" && (alInicio || esperandoSegundo)) {
    mostrarEnPantalla("-"); 
    debeSobrescribirPantalla = false; 
    return;
  }

  if (leerPantalla() === "-") return;

  operandoAnterior = leerPantalla();
  operacionPendiente = operacion;
  debeSobrescribirPantalla = true;
});

function resolverOperacion() {
  if (!operacionPendiente || leerPantalla() === "-") return;
  const a = operandoAnterior, b = leerPantalla();
  try {
    let resultado = "0";
    if (operacionPendiente === "sumar")            resultado = sumar(a, b);
    else if (operacionPendiente === "restar")      resultado = restar(a, b);
    else if (operacionPendiente === "multiplicar") resultado = multiplicarConDecimales(a, b);
    else if (operacionPendiente === "dividir")     resultado = dividirComoTexto(a, b);
    else if (operacionPendiente === "resto")       resultado = modulo(a, b);
    else if (operacionPendiente === "potencia")    resultado = potencia(a, b);
    mostrarEnPantalla(resultado);
  } catch { mostrarEnPantalla("Error"); }
  finally { operandoAnterior = null; operacionPendiente = null; debeSobrescribirPantalla = true; }
}

formulario.addEventListener("submit", (e) => { e.preventDefault(); resolverOperacion(); });

if (botonIgual) botonIgual.addEventListener("click", (e) => { e.preventDefault(); resolverOperacion(); });
