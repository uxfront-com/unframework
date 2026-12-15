export default function Help() {
	return (
		<div>
			<button type="button" popovertarget="help" popovertargetaction="toggle">
				Help
			</button>
			<div id="help" popover="auto">
				Press Escape to close.
			</div>
		</div>
	);
}
