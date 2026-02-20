// Helper function to wrap reports with empty state handling
export const withEmptyCheck = (
  data: any,
  renderFn: (data: any) => JSX.Element,
  emptyMessage: string = 'No data available for the selected period'
) => {
  // Check if data is empty
  const isEmpty = Array.isArray(data) 
    ? data.length === 0 
    : (typeof data === 'object' && (!data || Object.keys(data).length === 0 || data.totalEmployees === 0));

  if (isEmpty) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-400">{emptyMessage}</p>
      </div>
    );
  }

  return renderFn(data);
};
