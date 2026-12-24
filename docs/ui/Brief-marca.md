Brief · versión de trabajo · 24 de diciembre de 2026 · DAGN GROUP

# Brassa: marca y visual

Lo que sigue define cómo se ve y se siente el producto. El logotipo viene después, y no bloquea a nadie: los colores y la tipografía viven en un solo archivo, `packages/ui-tokens/tokens.css`, así que cambiarlos no toca el código de las pantallas.

## 1. Nombre de trabajo

**Brassa**, provisional. Es una grafía propia de una palabra básica, y según la búsqueda de Oscar no aparece registrada en INAPI.

Se mantiene así mientras se cierra la marca. Como la palabra original es común, la grafía con doble "s" le da algo propio. El nombre se usa solo en textos, nunca en el código ni en los identificadores de los repos (`carrito-*`).

## 2. Personalidad

### Cercana

Habla como el dueño que atiende en la barra, sin jerga técnica.

### Clara a distancia

Se lee desde un metro en la cocina, con las manos ocupadas.

### Confiable con la plata

Cada cobro, devolución y cuadre se ve exacto, sin adornos que distraigan.

## 3. Dirección visual

Base: **Material Design 3**, de Google, para la estructura, los estados y los componentes. Capa: **efecto vidrio** al estilo Apple, con transparencia y desenfoque, solo en paneles y tarjetas flotantes. El texto siempre va sobre una superficie sólida o con contraste suficiente.

**Ejemplo de tarjeta de vidrio**

Un panel flotante con desenfoque, borde de luz arriba y sombra suave.

### Reglas del vidrio

- Se usa en paneles, tarjetas y menús flotantes. Nunca de fondo de textos largos ni en pantallas de cocina.
- Con *reducir transparencia* activo en el sistema, el vidrio pasa a superficie sólida, sin desenfoque.
- Con *reducir movimiento*, se quitan las transiciones y las animaciones.
- Con *contraste alto*, desaparecen la transparencia y los bordes sutiles, y el texto va en negro o blanco puro.
- La opacidad del vidrio tiene un mínimo: por debajo de 55 % el contraste del texto deja de cumplir, así que el control no puede bajar de ahí.

## 4. Colores

Un color principal, cálido, que recuerda a la brasa y la comida. Los botones de resalte usan un degradado: luz arriba, sombra abajo, y un brillo interior.

**Brasa · principal**  
#C2410C

**Brasa clara**  
#F97316, luz del degradado

**Brasa oscura**  
#9A3412, sombra del degradado

**Listo · ok**  
#15803D

**Atención**  
#B45309

**Error**  
#B91C1C

### Neutros

| Token | Claro | Oscuro |
| --- | --- | --- |
| Fondo | #FAFAF9 | #0C0A09 |
| Superficie | #FFFFFF | #1C1917 |
| Texto | #1C1917 | #FAFAF9 |
| Texto secundario | #57534E | #D6D3D1 |

Los valores son de partida. Antes de aprobar el color principal, cada combinación de texto y fondo se prueba automáticamente con el mínimo WCAG AA (4,5:1 en texto normal). Si alguna falla, el color se oscurece hasta cumplir, en vez de bajar el contraste.

## 5. Botones y estados

| Estado | Cómo se ve |
| --- | --- |
| Reposo | Degradado, sombra interior y exterior. |
| Pasar el mouse o tocar | Brillo un 5 % más alto. Sin cambio de tamaño. |
| Foco con teclado | Contorno de 3 px, separado del botón. |
| Presionado | Sombra interior más marcada; se achica apenas. |
| Desactivado | Gris neutro, sin degradado, con motivo escrito cerca. |
| Tamaño táctil | Mínimo 48 px de alto, en todas las pantallas. En cocina, 56 px. |

## 6. Tipografía

**Inter**: Cobrar pedido · $12.500 · Mesa 4

**Atkinson Hyperlegible**: Cobrar pedido · $12.500 · Mesa 4

Ambas son de licencia libre (SIL Open Font License). Se alojan dentro del producto, no en servidores de terceros, para cumplir la política de seguridad del contenido.

**Por defecto:** Inter para todo. Atkinson Hyperlegible queda como opción de accesibilidad, porque fue diseñada para lectores con baja visión.

## 7. Personalización del usuario

Cada persona ajusta la apariencia desde su perfil, y el ajuste se recuerda en su cuenta. Son los mismos ajustes para dueño, caja y cocina, salvo lo indicado.

| Opción | Alcance | Regla |
| --- | --- | --- |
| Color de botones de resalte | Por negocio y por persona | Elegido de una lista de colores ya probados, o uno propio que pasa la prueba de contraste. Si no pasa, no se aplica. |
| Tamaño de texto | Por persona | 100, 115, 130 o 150 %. Todas las pantallas se ajustan sin cortar botones. |
| Tipografía | Por persona | Inter, Atkinson Hyperlegible, y una tercera a elegir. Todas con licencia libre. |
| Opacidad del vidrio | Por persona | De 55 % a 100 %. Por debajo de 55 % no se permite. |
| Contraste alto | Por persona | Desactiva la transparencia, sube los bordes y el texto a blanco o negro puro. |
| Tema | Por persona | Claro, oscuro, o del sistema (por defecto). |
| Reducir movimiento | Por persona | Quita transiciones. También se activa solo si el sistema lo pide. |

**Regla de seguridad:** la personalización solo cambia colores, tipos y tamaños. Nunca cambia el orden de los botones de cobro ni oculta una acción de anulación o devolución.

## 8. Accesibilidad, mínimos que no se negocian

- Texto normal con contraste de 4,5:1 o más; texto grande y elementos de interfaz, 3:1.
- Todo se puede usar con teclado, con foco visible.
- Ningún dato depende solo del color: cada estado también tiene texto o ícono.
- Las pantallas de caja y cocina son legibles a distancia, con una acción principal por pantalla.
- Todos los íconos llevan nombre accesible.

## 9. Sobre cada pantalla

| App | Vidrio | Notas |
| --- | --- | --- |
| Menú QR (cliente) | Solo en el encabezado y los botones flotantes | Liviano, pensado para celular de gama media. Sin degradados pesados de fondo. |
| Caja y cocina (operación) | No | Superficies sólidas, botones grandes, contraste reforzado. Nada de transparencia sobre texto. |
| Administración (dueño) | Sí, en paneles flotantes | Shell modular, como el aprobado. |
| Plataforma (DAGN) | Sí, en paneles flotantes | Mismo shell, con el color de marca propio de DAGN. |

## 10. Decisiones cerradas

1. Color principal #C2410C: aprobado.
2. Vidrio fuera de operación (caja y cocina): aprobado.
3. Inter por defecto: aprobado.
4. Nombre provisional Brassa, con doble "s", mientras se cierra la marca: aprobado.
5. Sin resplandor exterior en botones; solo luz interior y sombra de borde, para un sistema y no una página web: aprobado.

Este brief se mantiene al día: cuando una decisión cambie, se corrige aquí y en `tokens.css`.