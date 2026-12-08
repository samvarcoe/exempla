# Callers set CHANGED_FILES (newline-separated paths, listed with --no-renames)
# and call force_on_shared_inputs for each change they list.
# A pattern is an extended regex anchored at the start of the path; one that
# names a file ends with `$`.

BINDING_ONLY='\.md$|^core/requirements/|^(utils|adapters|tools)/[^/]+/requirements/'

# package.json is checked apart, by package_beyond_scripts.
SHARED_INPUTS='^(package-lock\.json|tsconfig\.json)$'

# Core's suite, with the parser, the logger, the serialiser and the adapters sub-modules every run goes through.
CORE_SUITE='core/src/|core/tests/|core/\.mocharc\.json$|utils/(gherkin|logger|serialiser)/src/|adapters/(driver|harness|reporter|runner-variants)/src/'

UTILS_SUITE='utils/[^/]+/(src|tests)/|utils/\.mocharc\.json$'

# Not the mutation gate or harness/tests/e2e/: each has a suite of its own.
ADAPTERS_SUITE='adapters/(driver|harness|reporter|runner-variants)/(src|tests/acceptance|tests/support)/|adapters/\.mocharc\.json$'

# The HTML report's suite reads records core writes, and launches them through the adapters sub-modules.
TOOLS_SUITE='tools/[^/]+/(src|tests)/|tools/\.mocharc\.json$|core/src/|core/tests/acceptance/fixtures/support/|utils/(gherkin|logger|serialiser)/src/|adapters/(driver|harness|reporter|runner-variants)/src/'

GATE='adapters/mutation-gate/src/'

matches() {
	list=$1
	shift
	for pattern in "$@"; do
		if printf '%s\n' "$list" | grep -qE "^($pattern)"; then
			return 0
		fi
	done
	return 1
}

should_run() {
	[ "${FORCE_ALL:-0}" = "1" ] && return 0
	matches "$(printf '%s\n' "$CHANGED_FILES" | grep -vE "$BINDING_ONLY")" "$@"
}

should_bind() {
	[ "${FORCE_ALL:-0}" = "1" ] && return 0
	matches "$CHANGED_FILES" "$@"
}

# force_on_shared_inputs <files> <before> <after>, where an empty revision is
# the index.
force_on_shared_inputs() {
	if printf '%s\n' "$1" | grep -qE "$SHARED_INPUTS"; then
		FORCE_ALL=1
	elif printf '%s\n' "$1" | grep -qx 'package\.json' && package_beyond_scripts "$2" "$3"; then
		FORCE_ALL=1
	fi
}

package_beyond_scripts() {
	node -e '
		const [before, after] = process.argv.slice(1).map((text) => {
			try {
				const manifest = JSON.parse(text);
				delete manifest.scripts;
				return JSON.stringify(manifest);
			}
			catch {
				return undefined;
			}
		});
		process.exit(before !== undefined && before === after ? 1 : 0);
	' "$(git show "$1:package.json" 2>/dev/null)" "$(git show "$2:package.json" 2>/dev/null)"
}
