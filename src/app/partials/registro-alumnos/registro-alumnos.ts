import { Component, inject, Input, OnInit } from '@angular/core';
import { Location } from '@angular/common';
import { DateAdapter, MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerInputEvent } from '@angular/material/datepicker';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { alumnosService } from '../../services/alumnos-service';
import { AuthService } from '../../services/auth-service';
import { DatosAlumno, ErroresFormulario } from '../../interfaces/usuarios.interfaces';
import { NotificationService } from '../../services/tools/notification-service';
import { mensajeError } from '../../shared/mensaje-error';
import { AdaptadorFechaEs, FORMATOS_FECHA_ES } from '../../shared/adaptador-fecha-es';
import { formatearFecha, parsearFecha, soloLetras } from '../../shared/utils-formulario';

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
  // Modo edición: el formulario se llena con los datos del alumno con id "idUser"
  @Input() editar: boolean = false;
  @Input() idUser: number = 0;

  //Inyectar el servicio Location para poder regresar a la página anterior
  private location = inject(Location);
  //Inyectar el servicio de alumnos para poder registrar y actualizar los datos del alumno
  private alumnosService = inject(alumnosService);
  private authService = inject(AuthService);
  //Inyectar el servicio de notificaciones para mostrar mensajes al usuario
  private notificationService = inject(NotificationService);

  //Declarar las variables para el formulario de registro
  public alumno: DatosAlumno = this.alumnosService.esquemaAlumno();
  public errors: ErroresFormulario = {};
  // Evita envíos duplicados y deshabilita el formulario mientras se cargan los datos
  public enviando: boolean = false;
  public cargando: boolean = false;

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
    this.alumno.rol = this.rol || 'alumno';

    if (this.editar) {
      this.cargarAlumno();
    }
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
    this.errors = this.alumnosService.validaralumno(this.alumno, false);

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

  public actualizar(): void {
    this.errors = this.alumnosService.validaralumno(this.alumno, true);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    this.enviando = true;
    this.alumnosService.actualizarAlumno(this.alumno).subscribe({
      next: () => {
        this.enviando = false;
        // Si el alumno editó su propio perfil, se refresca el nombre mostrado en la sesión
        if (this.alumno.email === this.authService.getUserEmail()) {
          this.authService.actualizarNombreSesion(this.alumno.first_name, this.alumno.last_name);
        }
        this.notificationService.success('Alumno actualizado correctamente');
        this.regresar();
      },
      error: (error) => {
        this.enviando = false;
        this.notificationService.error(mensajeError(error, 'Error al actualizar el alumno'));
      }
    });
  }

  // Obtiene los datos del alumno por su id y los muestra en el formulario
  private cargarAlumno(): void {
    this.cargando = true;
    this.alumnosService.obtenerAlumnoPorID(this.idUser).subscribe({
      next: (response) => {
        this.cargando = false;

        // Un alumno solo puede editar su propio registro; el backend debe validarlo también
        if (this.authService.isStudent() && response.user.id !== Number(this.authService.getUserId())) {
          this.notificationService.error('No tienes permisos para editar este alumno');
          this.regresar();
          return;
        }

        this.alumno = this.alumnosService.alumnoAFormulario(response);
        this.fechaVisual = parsearFecha(response.fecha_nacimiento);
      },
      error: (error) => {
        this.cargando = false;
        this.notificationService.error(mensajeError(error, 'No se pudieron obtener los datos del alumno'));
        this.regresar();
      }
    });
  }
}
