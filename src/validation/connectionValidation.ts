import Joi from 'joi';
import { CreateConnectionRequest, UpdateConnectionRequest } from '../models/Connection';

const connectionTypeSchema = Joi.string().valid('network', 'dependency', 'data_flow');
const protocolSchema = Joi.string().valid('tcp', 'udp', 'http', 'https');

export const createConnectionSchema = Joi.object<CreateConnectionRequest>({
  sourceServerId: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      'number.base': 'Source server ID must be a number',
      'number.positive': 'Source server ID must be positive',
      'any.required': 'Source server ID is required'
    }),
  
  targetServerId: Joi.number()
    .integer()
    .positive()
    .required()
    .not(Joi.ref('sourceServerId'))
    .messages({
      'number.base': 'Target server ID must be a number',
      'number.positive': 'Target server ID must be positive',
      'any.required': 'Target server ID is required',
      'any.invalid': 'Target server cannot be the same as source server'
    }),
  
  connectionType: connectionTypeSchema.optional(),
  
  port: Joi.number()
    .integer()
    .min(1)
    .max(65535)
    .optional()
    .messages({
      'number.base': 'Port must be a number',
      'number.min': 'Port must be between 1 and 65535',
      'number.max': 'Port must be between 1 and 65535'
    }),
  
  protocol: protocolSchema.optional(),
  
  description: Joi.string()
    .trim()
    .max(1000)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Description must not exceed 1000 characters'
    })
});

export const updateConnectionSchema = Joi.object<UpdateConnectionRequest>({
  connectionType: connectionTypeSchema.optional(),
  
  port: Joi.number()
    .integer()
    .min(1)
    .max(65535)
    .optional()
    .messages({
      'number.base': 'Port must be a number',
      'number.min': 'Port must be between 1 and 65535',
      'number.max': 'Port must be between 1 and 65535'
    }),
  
  protocol: protocolSchema.optional(),
  
  description: Joi.string()
    .trim()
    .max(1000)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Description must not exceed 1000 characters'
    })
});

// Validation helper functions
export const validateCreateConnection = (data: unknown) => {
  return createConnectionSchema.validate(data, { abortEarly: false });
};

export const validateUpdateConnection = (data: unknown) => {
  return updateConnectionSchema.validate(data, { abortEarly: false });
};