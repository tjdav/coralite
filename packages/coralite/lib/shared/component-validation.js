import {
  createValidationContext,
  parseIgnoreDirectives,
  parseScriptAST,
  validateTemplate,
  validateAttributes,
  validateContextOptions,
  validateServerBlock,
  validateGetters,
  validateSlots,
  validateStyle,
  validateClientBlock,
  validateClientNodeGlobals,
  validateDefensiveGuards,
  collectDeadCode
} from '../server/validator/index.js'

/**
 * Validates Coralite component source code without filesystem access.
 * This is safe for both Node.js (build/server) and bundled browser runtimes.
 *
 * @param {string} sourceCode - Raw component file content.
 * @param {string} [filePath=''] - Virtual file path used in diagnostics.
 * @returns {object} Validation result with diagnostics, metadata, and coverage metrics.
 */
export function validateComponentSource (sourceCode, filePath = '') {
  const context = createValidationContext(sourceCode, filePath, { kind: 'component' })

  parseIgnoreDirectives(context)
  parseScriptAST(context)
  validateTemplate(context)

  if (context.configObj) {
    validateAttributes(context)
    validateContextOptions(context)
    validateServerBlock(context)
    validateGetters(context)
    validateSlots(context)
    validateStyle(context)
    validateClientBlock(context)
    validateClientNodeGlobals(context)
    validateDefensiveGuards(context)
  }

  return collectDeadCode(context)
}
