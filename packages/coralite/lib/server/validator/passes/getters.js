import { getPropKeyName, createDiagnostic } from '../helpers.js'
import { analyzeFunctionBlock } from '../function-analyzer.js'

/**
 * Pass 6: Getters validation and inter-getter dependency tracking.
 * Analyzes getter function bodies for state reads, inter-getter state dependencies, and ref calls,
 * and reports circular dependencies (CORALITE-E206) where a getter reads state under its own name.
 *
 * @param {object} context - ValidationContext instance
 */
export function validateGetters (context) {
  const {
    configProps,
    getterStateDependencies,
    refsCalls,
    getterLocations,
    filePath,
    sourceCode,
    isEntireComponentIgnored
  } = context

  const gettersProp = configProps.get('getters')
  if (!gettersProp || gettersProp.value.type !== 'ObjectExpression') {
    return
  }

  /** @type {Map<string, Set<string>>} */
  const dependencies = new Map()

  for (const getterProp of gettersProp.value.properties) {
    if (getterProp.type !== 'Property') {
      continue
    }
    const gName = getPropKeyName(getterProp)
    if (!gName) {
      continue
    }
    if (
      getterProp.value.type === 'ArrowFunctionExpression' ||
      getterProp.value.type === 'FunctionExpression'
    ) {
      const getterDeps = new Set()
      analyzeFunctionBlock(getterProp.value, getterDeps, refsCalls, true, false, 0, false, false, context)
      for (const dep of getterDeps) {
        getterStateDependencies.add(dep)
      }
      dependencies.set(gName, getterDeps)
    }
  }

  if (isEntireComponentIgnored) {
    return
  }

  const visitState = new Map()
  const stack = []
  const reported = new Set()

  const reportCycle = (cycle) => {
    const members = cycle.slice(0, -1)
    const key = [...members].sort().join('\u0000')
    if (reported.has(key)) {
      return
    }
    reported.add(key)

    const path = cycle.join(' → ')
    const origin = members[0]
    const loc = getterLocations.get(origin) || {
      line: 1,
      column: 1
    }
    context.diagnostics.push(createDiagnostic({
      code: 'CORALITE-E206',
      severity: 'error',
      message: `Getter '${origin}' has a circular dependency: ${path}.`,
      filePath,
      line: loc.line,
      column: loc.column,
      sourceCode,
      cause: `A getter resolves state under its own name (${path}), so it re-enters itself. Getter names shadow state properties.`,
      fix: 'Rename the getter or the state key it reads.'
    }))
  }

  const visit = (name) => {
    visitState.set(name, 1)
    stack.push(name)

    for (const dep of dependencies.get(name) || []) {
      if (!dependencies.has(dep)) {
        continue
      }
      const depState = visitState.get(dep) || 0
      if (depState === 1) {
        reportCycle(stack.slice(stack.indexOf(dep)).concat(dep))
      } else if (depState === 0) {
        visit(dep)
      }
    }

    stack.pop()
    visitState.set(name, 2)
  }

  for (const name of dependencies.keys()) {
    if ((visitState.get(name) || 0) === 0) {
      visit(name)
    }
  }
}
