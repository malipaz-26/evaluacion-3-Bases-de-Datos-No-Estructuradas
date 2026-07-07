$(document).ready(function () {
    // Al cargar la página, traemos los usuarios para poblar el selector dinámicamente
    cargarSelectUsuarios();
});

function cargarSelectUsuarios() {
    fetch('http://localhost:3000/obtenerUsuarios')
        .then(response => response.json())
        .then(usuarios => {
            const select = $('#selectUsuario');
            usuarios.forEach(user => {
                // Insertamos cada usuario usando su RUT como valor de enlace relacional
                select.append(`<option value="${user.rut}">${user.nombre} (${user.rut})</option>`);
            });
        })
        .catch(error => {
            console.error('Error al cargar la lista de usuarios:', error);
        });
}

function validarYEnviarEvento() {
    // Escondemos errores previos
    $('#errorFormulario').hide();
    $('#listaErrores').empty();

    // Captura de datos con jQuery
    const usuario = $('#selectUsuario').val();
    const nombre = $('#input_nombre').val().trim();
    const categoria = $('#input_categoria').val().trim();
    const lugar = $('#input_lugar').val().trim();
    const fecha = $('#input_fecha').val();
    const hora = $('#input_hora').val();
    const costo = $('#input_costo').val();
    const organizador = $('#input_organizador').val().trim();
    const descripcion = $('#txt_descripcion').val().trim();
    const estado = $('#selectEstado').val();

    // Validaciones básicas de campos obligatorios
    let errores = [];
    if (!usuario) errores.push("Debe seleccionar un usuario para asociar el evento.");
    if (!nombre) errores.push("El campo Nombre del Evento es obligatorio.");
    if (!categoria) errores.push("El campo Categoría es obligatorio.");
    if (!lugar) errores.push("El campo Lugar es obligatorio.");
    if (!fecha) errores.push("La Fecha del evento es obligatoria.");
    if (!hora) errores.push("La Hora del evento es obligatoria.");
    if (!costo || costo < 0) errores.push("El Costo debe ser un número válido mayor o igual a 0.");
    if (!organizador) errores.push("El campo Organizador es obligatorio.");

    if (errores.length > 0) {
        errores.forEach(err => $('#listaErrores').append(`<li>${err}</li>`));
        $('#errorFormulario').show();
        window.scrollTo(0, 0);
        return;
    }

    // Estructuración del objeto JSON a enviar al backend
    const datosEvento = {
        usuario, nombre, categoria, lugar, fecha, hora,
        costo: Number(costo), // Cast obligatorio para que coincida con el tipo Number de Mongoose
        organizador, descripcion, estado
    };

    // Envío de datos mediante método POST
    fetch('http://localhost:3000/guardarEvento', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(datosEvento)
    })
    .then(response => response.json())
    .then(data => {
        if (data.ok) {
            alert("¡PUNTO LOGRADO! Evento guardado correctamente en MongoDB.");
            document.getElementById('formularioEvento').reset();
        } else {
            alert("Error del servidor: " + data.message);
        }
    })
    .catch(error => {
        console.error('Error al realizar la petición POST:', error);
        alert("No fue posible conectar con el servidor.");
    });
}