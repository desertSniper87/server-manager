import Joi from 'joi';
import { CreateServerRequest, UpdateServerRequest, ServerSearchParams } from '../models/Server';

const serverTypeSchema = Joi.string().valid('physical', 'virtual', 'container');
const serverStatusSchema = Joi.string().valid('active', 'inactive', 'maintenance');
const stackEnvironmentSchema = Joi.string().valid('prod', 'staging', 'test');

export const createServerSchema = Joi.object<CreateServerRequest>({
  name: Joi.string()
    .trim()
    .min(1)
    .max(255)
    .required()
    .messages({
      'string.empty': 'Server name is required',
      'string.max': 'Server name must not exceed 255 characters'
    }),
  
  hostname: Joi.string()
    .trim()
    .max(255)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Hostname must not exceed 255 characters'
    }),
  
  ipAddress: Joi.string()
    .trim()
    .ip({ version: ['ipv4', 'ipv6'] })
    .optional()
    .allow('')
    .messages({
      'string.ip': 'IP address must be a valid IPv4 or IPv6 address'
    }),
  
  operatingSystem: Joi.string()
    .trim()
    .max(100)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Operating system must not exceed 100 characters'
    }),
  
  serverType: serverTypeSchema.optional(),
  
  stack: stackEnvironmentSchema.required().messages({
    'any.required': 'Stack environment is required',
    'any.only': 'Stack must be one of: prod, staging, test'
  }),
  
  description: Joi.string()
    .trim()
    .max(1000)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Description must not exceed 1000 characters'
    }),
  
  status: serverStatusSchema.optional().default('active')
});

export const updateServerSchema = Joi.object<UpdateServerRequest>({
  name: Joi.string()
    .trim()
    .min(1)
    .max(255)
    .optional()
    .messages({
      'string.empty': 'Server name cannot be empty',
      'string.max': 'Server name must not exceed 255 characters'
    }),
  
  hostname: Joi.string()
    .trim()
    .max(255)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Hostname must not exceed 255 characters'
    }),
  
  ipAddress: Joi.string()
    .trim()
    .ip({ version: ['ipv4', 'ipv6'] })
    .optional()
    .allow('')
    .messages({
      'string.ip': 'IP address must be a valid IPv4 or IPv6 address'
    }),
  
  operatingSystem: Joi.string()
    .trim()
    .max(100)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Operating system must not exceed 100 characters'
    }),
  
  serverType: serverTypeSchema.optional(),
  
  stack: stackEnvironmentSchema.optional().messages({
    'any.only': 'Stack must be one of: prod, staging, test'
  }),
  
  description: Joi.string()
    .trim()
    .max(1000)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Description must not exceed 1000 characters'
    }),
  
  status: serverStatusSchema.optional()
});

export const serverSearchSchema = Joi.object<ServerSearchParams>({
  search: Joi.string().trim().max(255).optional().allow(''),
  stack: stackEnvironmentSchema.optional(),
  status: serverStatusSchema.optional(),
  serverType: serverTypeSchema.optional(),
  sortBy: Joi.string().valid('id', 'name', 'hostname', 'stack', 'status', 'createdAt', 'updatedAt').optional(),
  sortOrder: Joi.string().valid('asc', 'desc').optional().default('asc'),
  limit: Joi.number().integer().min(1).max(1000).optional().default(50),
  offset: Joi.number().integer().min(0).optional().default(0)
});

// Validation helper functions
export const validateCreateServer = (data: unknown) => {
  return createServerSchema.validate(data, { abortEarly: false });
};

export const validateUpdateServer = (data: unknown) => {
  return updateServerSchema.validate(data, { abortEarly: false });
};

export const validateServerSearch = (data: unknown) => {
  return serverSearchSchema.validate(data, { abortEarly: false });
};