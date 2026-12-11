import { body } from 'express-validator';
import { DEPARTMENT, PROJECT_STATUS, PROJECT_TYPE } from '../../constants/project.constants.js';

const fields = (required: boolean) => {
  const title = required ? body('title') : body('title').optional();
  const type = required ? body('type') : body('type').optional();
  return [
    title
      .isString()
      .trim()
      .isLength({ min: 3, max: 120 })
      .withMessage('Title should be 3 - 120 characters'),
    type
      .isIn(Object.values(PROJECT_TYPE))
      .withMessage('Project type is not found!'),
    body('description')
      .optional()
      .isString()
      .isLength({ max: 2000 })
      .withMessage('Description should be at most 2000 characters'),
    body('region').optional().isString().withMessage('Region should be a string'),
    body('startDate')
      .optional()
      .isISO8601()
      .withMessage('Start date should be a valid date'),
  ];
};

export const validateProject = fields(true);

export const validateProjectUpdate = [
  ...fields(false),
  body('status')
    .optional()
    .isIn(Object.values(PROJECT_STATUS))
    .withMessage('Project status is not found!'),
];

export const validateProjectMember = [
  body('name')
    .isString()
    .trim()
    .isLength({ min: 1, max: 120 })
    .withMessage('Name should be 1 - 120 characters'),
  body('roleTitle')
    .isString()
    .trim()
    .isLength({ min: 1, max: 120 })
    .withMessage('Role title should be 1 - 120 characters'),
  body('department')
    .isIn(Object.values(DEPARTMENT))
    .withMessage('Department should be CAST or CREW'),
  body('userId').optional().isString().withMessage('User id should be a string'),
];
