import { Component, inject, Input, OnInit } from '@angular/core';
import { Location } from '@angular/common';
import { DateAdapter, MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerInputEvent } from '@angular/material/datepicker';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { alumnosService } from '../../services/alumnos-service';
import { DatosAlumno, ErroresFormulario } from '../../interfaces/usuarios.interfaces';
import { NotificationService } from '../../services/tools/notification-service';
import { mensajeError } from '../../shared/mensaje-error';
import { AdaptadorFechaEs, FORMATOS_FECHA_ES } from '../../shared/adaptador-fecha-es';
import { formatearFecha, soloLetras } from '../../shared/utils-formulario';

@Component({
  selector: 'app-registro-alumnos',
  imports: [
    ...SHARED_IMPORTS
  ],
  providers: [
    provideNativeDateAdapter(FORMATOS_FECHA_ES),
    { provide: DateAdapter, useClass: AdaptadorFechaEs },
    { provide: MAT_DATE_LOCALE, useValue: 'es-MX' },
  ],
  templateUrl: './registro-alumnos.html',
  styleUrl: './registro-alumnos.scss',
})
export class RegistroAlumnos implements OnInit {
  @Input() rol: string = '';
  @Input() datos_user: DatosAlumno = {} as DatosAlumno;

  //Inyectar el servicio Location para poder regresar a la página anterior
  private location = inject(Location);
  //Inyectar el servicio de alumnos para poder registrar y actualizar los datos del alumno
  private alumnosService = inject(alumnosService);
  //Inyectar el servicio de notificaciones para mostrar mensajes al usuario
  private notificationService = inject(NotificationService);

  //Declarar las variables para el formulario de registro
  public alumno: any = {};
  public errors: ErroresFormulario = {};
  public editar: boolean = false;
  public idUser: number = 0;
  public enviando: boolean = false;

  //Variables para el campo de contraseña
  public hide_1: boolean = false;
  public hide_2: boolean = false;
  public inputType_1: string = 'password';
  public inputType_2: string = 'password';

  // Fecha que muestra el datepicker; el valor YYYY-MM-DD que espera el servicio se guarda en alumno.fecha_nacimiento
  public fechaVisual: Date | null = null;
  // La fecha de nacimiento no puede ser futura
  public maxDate: Date = new Date();

  public soloLetras = soloLetras;

  ngOnInit(): void {
    //Si el rol es alumno, se inicializa el objeto alumno con los datos del usuario
    this.alumno = this.alumnosService.esquemaAlumno();
    this.alumno.rol = this.rol || 'alumno';
  }

  public regresar(): void {
    this.location.back();
  }

  public showPassword(): void {
    this.inputType_1 = this.hide_1 ? 'password' : 'text';
    this.hide_1 = !this.hide_1;
  }

  public showPwdConfirmar(): void {
    this.inputType_2 = this.hide_2 ? 'password' : 'text';
    this.hide_2 = !this.hide_2;
  }

  // Se ejecuta al elegir una fecha en el calendario o al escribirla en el campo
  public changeFecha(event: MatDatepickerInputEvent<Date>): void {
    this.alumno.fecha_nacimiento = event.value ? formatearFecha(event.value) : '';
  }

  public registrar(): void {
    this.errors = this.alumnosService.validaralumno(this.alumno, this.editar);

    // Si hay errores de validación, no se procede con el registro
    if (Object.keys(this.errors).length > 0) {
      return;
    }

    this.alumno.rol = this.rol || 'alumno';

    this.enviando = true;
    this.alumnosService.registrarAlumno(this.alumno).subscribe({
      next: () => {
        this.enviando = false;
        this.notificationService.success('Alumno registrado correctamente');
        this.regresar();
      },
      error: (error) => {
        this.enviando = false;
        this.notificationService.error(mensajeError(error, 'Error al registrar el alumno'));
      }
    });
  }

  public actualizar(): void {}
}
