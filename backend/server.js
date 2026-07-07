// Importar depedencias del backend, cada librería se almacenará en una constante
// La dependencia se almacenará como un objeto
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Iniciamos nuestra aplicación express
const aplicacion = express();
const puerto = 3000;

// Instanciamos las depedencias de nuetra aplicación
aplicacion.use(cors());
aplicacion.use(express.json());

// Conexion a MongoDB
mongoose.connect('mongodb://localhost:27017/IEI_N3_C2')
    .then(() => console.log('Conexión Exitosa!'))
    .catch((excepcion) => console.log('No ha sido posible conectarse a la DB: ', excepcion));

// Testear si efectivamente la APP está corriendo en el puerto especificado
const PORT = process.env.PORT || 3000;
aplicacion.listen(PORT, () => console.log(`Corriendo en el puerto: ${PORT}`));

const direccion = new mongoose.Schema({
    comuna: String,
    calle: String,
    numero: String,
    departamento: String,
    codigoPostal: String
});

const usuario = new mongoose.Schema({
    nombre: String,
    rut: String,
    correo: String,
    telefono: String,
    fechaNacimiento: String,
    nacionalidad: String,
    genero: String,
    direccion: [direccion],
    contrasena: String
});

const Usuario = mongoose.model('Usuario', usuario, 'usuarios');

const pais = new mongoose.Schema({
    nombre: String,
    iso2: String,
    iso3: String,
    codigoPais: String,
    nacionalidad: String
});

const Pais = mongoose.model('Pais', pais, 'paises');

const comuna = new mongoose.Schema({
    codigo: String,
    nombre: String,
    region: String
});

const Comuna = mongoose.model('Comuna', comuna, 'comunas');

const eventoSchema = new mongoose.Schema({
    usuario: { type: String, required: true }, // Guardará el RUT del usuario para relacionarlos
    nombre: String,
    categoria: String,
    lugar: String,
    fecha: String,
    hora: String,
    costo: Number, 
    organizador: String,
    descripcion: String,
    estado: String
});

const Evento = mongoose.model('Evento', eventoSchema, 'eventos');

// Método POST para guardar datos de USUARIO
// Definimos el "ENDPOINT" o ruta final donde se canalizará la REQUEST (solicitud)
aplicacion.post('/guardarUsuario', async (solicitud, respuesta) => {
    try {
        const { nombre, rut, correo, telefono, fechaNacimiento, nacionalidad, genero, direccion, contrasena } = solicitud.body;
        // Encriptamos la contraseña recibida desde frontend
        const salt = bcrypt.genSaltSync(10);
        const contrasenaHash = bcrypt.hashSync(contrasena, salt);
        // Parseamos el objeto dirección que viene del frontend, en un objeto objetoDireccion
        const objetoDireccion = JSON.parse(direccion);
        const nuevoUsuario = new Usuario({ nombre, rut, correo, telefono, fechaNacimiento, nacionalidad, genero, direccion: objetoDireccion, contrasena: contrasenaHash });

        await nuevoUsuario.save();
        respuesta.status(200).json({ message: 'Datos Ingresados Correctamente' });
    }
    catch (excepcion) {
        respuesta.status(500).json({ message: 'No ha sido posible guardar los datos: ', excepcion });
    }
});

// Método GET para leer datos de USUARIOS
aplicacion.get('/obtenerUsuarios', async (request, response) => {
    try {
        // Obtenemos una lista de objetos de tipo Usuario
        // Usamos agregaciones para obtener info desde otras colecciones e incorporarlas a nuestra colección
        const usuarios = await Usuario.aggregate([{
            $lookup: {
                from: 'paises', // Colección desde la que queremos traer datos
                localField: 'nacionalidad', // Campo de la colección con la info a buscar
                foreignField: 'iso2', // Campo de la colecci´pn referenciada que quiero mostrar
                as: 'gentilicio' // Nuevo nombre del campo con la info
            }
        }]);

        // En la RESPONSE (res) formateamos los usuarios como JSON y los enviamos
        response.json(usuarios);
    } catch (excepcion) {
        response.status(500).json({ message: 'No ha sido posible obtener los datos. ', excepcion });
    }
});

// Método GET para leer datos de PAISES
aplicacion.get('/obtenerPaises', async (request, response) => {
    try {
        const paises = await Pais.find();
        response.json(paises);
    } catch (excepcion) {
        response.status(500).json({ message: 'No ha sido posible obtener los datos. ', excepcion });
    }
});

// Método GET para leer datos de COMUNAS
aplicacion.get('/obtenerComunas', async (request, response) => {
    try {
        const comunas = await Comuna.find();
        response.json(comunas);
    } catch (excepcion) {
        response.status(500).json({ message: 'No ha sido posible obtener los datos. ', excepcion });
    }
});


aplicacion.get('/obtenerUsuario/:id', async (solicitud, respuesta) => {
    try {
        const idUsuario = solicitud.params.id;
        const usuarioEncontrado = await Usuario.findById(idUsuario);

        if (!usuarioEncontrado) {
            return respuesta.status(404).json({
                ok: false,
                message: 'El usuario solicitado no existe en el sistema.'
            });
        }

        respuesta.status(200).json({
            ok: true,
            usuario: usuarioEncontrado
        });

    } catch (excepcion) {
        console.error('Error interno al consultar el ID:', excepcion);
        respuesta.status(500).json({
            ok: false,
            message: 'No ha sido posible procesar la solicitud de búsqueda.',
            excepcion
        });
    }
});


// 1. MÉTODO POST
aplicacion.post('/guardarEvento', async (solicitud, respuesta) => {
    try {
        const { usuario, nombre, categoria, lugar, fecha, hora, costo, organizador, descripcion, estado } = solicitud.body;

        const nuevoEvento = new Evento({
            usuario, nombre, categoria, lugar, fecha, hora, costo, organizador, descripcion, estado
        });

        await nuevoEvento.save();
        respuesta.status(201).json({ ok: true, message: 'Evento registrado correctamente' });
    } catch (excepcion) {
        respuesta.status(500).json({ ok: false, message: 'Error al guardar el evento', excepcion });
    }
});

// 2. MÉTODO GET GENERAL CON LOOKUP 
aplicacion.get('/obtenerEventos', async (request, response) => {
    try {
        const eventosConUsuario = await Evento.aggregate([
            {
                $lookup: {
                    from: 'usuarios',       
                    localField: 'usuario',   
                    foreignField: 'rut',    
                    as: 'datosUsuario'       
                }
            }
        ]);
        response.status(200).json(eventosConUsuario);
    } catch (excepcion) {
        response.status(500).json({ message: 'Error en la búsqueda avanzada de eventos.', excepcion });
    }
});

aplicacion.get('/obtenerEvento/:id', async (solicitud, respuesta) => {
    try {
        const idEvento = solicitud.params.id;
        const eventoEncontrado = await Evento.findById(idEvento);

        if (!eventoEncontrado) {
            return respuesta.status(404).json({
                ok: false,
                message: 'El evento solicitado no existe.'
            });
        }

        respuesta.status(200).json({
            ok: true,
            evento: eventoEncontrado
        });
    } catch (excepcion) {
        respuesta.status(500).json({ ok: false, message: 'Error interno en la búsqueda.', excepcion });
    }
});


// Si hay un error ERR_CONNECTION_REFUSED, puede ser porque el puerto estaba en uso...
// Usando el terminal de windows, buscamos el ID de la aplicación: netstat -ano | findstr :3000
// Teniendo el ID de la aplicación: taskkill /PID id_app /F