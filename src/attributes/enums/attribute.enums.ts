/** How the frontend should render the attribute's values */
export enum AttributeDisplayTypeEnum {
  TEXT = 'text',
  COLOR_SWATCH = 'color_swatch',
  SIZE = 'size',
}

/**
 * What happens when a value (or the whole attribute) is deleted while products use it.
 *  - RESTRICT (strict):  deletion is blocked; set the value Inactive instead.
 *  - DETACH (flexible):  deletion is allowed; the value is removed from the products using it.
 * Variant (stock) attributes are always RESTRICT, because removing a value would delete stock units.
 */
export enum AttributeDeletePolicyEnum {
  RESTRICT = 'restrict',
  DETACH = 'detach',
}
