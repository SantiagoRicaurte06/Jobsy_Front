# Controles de fecha, mes y hora (Front#92)

Las pantallas no usan `<input type="date|time|month">` directo: usan `jobsy-campo-fecha` (`shared/components/campo-fecha`).

```html
<label class="etiqueta" for="fecha">Fecha</label>
<jobsy-campo-fecha idCampo="fecha" tipo="date" [min]="fechaMin" [max]="fechaMax" [requerido]="true"
  [invalido]="!!errores()['fecha']" [describedby]="errores()['fecha'] ? 'e-fecha' : null"
  [ngModel]="fecha()" (ngModelChange)="fecha.set($event)" name="fecha" />
```

- Funciona con `ngModel` (ControlValueAccessor). Sin `<label for>`, usar `[etiqueta]` (se vuelve `aria-label`).
- La hora va de 15 en 15 minutos salvo que se pase `[paso]`.
- Por dentro es el control nativo: teclado, lector de pantalla y selector del sistema en móvil los da la plataforma. El aspecto común sale de `styles.scss` (`.campo:is([type=date], [type=time], [type=month])`).
- Grupos de botones de filtro: `[attr.aria-pressed]` en cada botón y foco visible (`button[aria-pressed]:focus-visible`).

Comprobación: `grep -rn 'type="\(date\|time\|month\)"' src/app/pages` no devuelve nada.

Pendiente fuera del código: revisión con lector de pantalla y capturas en móvil y escritorio.
