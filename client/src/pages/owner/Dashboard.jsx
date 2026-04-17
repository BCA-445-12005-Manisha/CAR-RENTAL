import React, { useEffect, useRef, useState } from 'react'
import { assets } from '../../assets/assets'
import Title from '../../components/owner/Title'
import { useAppContext } from '../../context/AppContext'
import toast from 'react-hot-toast'
import { jsPDF } from 'jspdf'
import html2canvas from 'html2canvas'

const Dashboard = () => {

  const {axios, isOwner, currency} = useAppContext()

  const [data, setData] = useState({
    totalCars: 0,
    totalBookings: 0,
    pendingBookings: 0,
    completedBookings: 0,
    recentBookings: [],
    monthlyRevenue: 0,
    bookingsByMonth: [],
    salesByCar: [],
    categorySales: [],
    locationSales: [],
    bookingStatusSummary: [],
    availabilitySummary: [],
  })
  const reportRef = useRef(null)
  const [reportGenerated, setReportGenerated] = useState(false)

  const dashboardCards = [
    {title: "Total Cars", value: data.totalCars, icon: assets.carIconColored},
    {title: "Total Bookings", value: data.totalBookings, icon: assets.listIconColored},
    {title: "Pending", value: data.pendingBookings, icon: assets.cautionIconColored},
    {title: "Confirmed", value: data.completedBookings, icon: assets.listIconColored},
  ]

  const fetchDashboardData = async ()=>{
    try {
       const { data } = await axios.get('/api/owner/dashboard')
       if (data.success){
        setData(data.dashboardData)
       }else{
        toast.error(data.message)
       }
    } catch (error) {
      toast.error(error.message)
    }
  }

  const generateSalesReport = () => {
    if (data.totalBookings === 0) {
      toast.error('No sales data available to generate report')
      return
    }

    setReportGenerated(true)
    toast.success('Sales report generated')
  }

  const exportReportAsPdf = async () => {
    if (!reportRef.current) {
      toast.error('Nothing to export')
      return
    }

    try {
      const element = reportRef.current
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        onclone: (clonedDoc) => {
          const safeStyle = clonedDoc.createElement('style')
          safeStyle.textContent = `
*,
*::before,
*::after {
  color: #000 !important;
  background-color: #fff !important;
  border-color: #ccc !important;
  fill: #000 !important;
  stroke: #000 !important;
  box-shadow: none !important;
  text-shadow: none !important;
}
`
          clonedDoc.head.appendChild(safeStyle)

          clonedDoc.querySelectorAll('*').forEach((el) => {
            ['color', 'background-color', 'border-color', 'fill', 'stroke'].forEach((prop) => {
              const styleVal = clonedDoc.defaultView.getComputedStyle(el).getPropertyValue(prop)
              if (styleVal && (styleVal.includes('oklch') || styleVal.includes('oklab'))) {
                el.style.setProperty(prop, prop === 'background-color' ? '#fff' : '#000', 'important')
              }
            })
          })
        },
      })
      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: 'a4' })
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = pdf.internal.pageSize.getHeight()
      const imgProps = pdf.getImageProperties(imgData)
      const imgWidth = pdfWidth
      const imgHeight = (imgProps.height * imgWidth) / imgProps.width
      let heightLeft = imgHeight
      let position = 0

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
      heightLeft -= pdfHeight

      while (heightLeft > 0) {
        position = heightLeft - imgHeight
        pdf.addPage()
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
        heightLeft -= pdfHeight
      }

      pdf.save('sales-report.pdf')
      toast.success('Report exported as PDF')
    } catch (error) {
      console.error('PDF export error:', error)
      toast.error(`Failed to export PDF: ${error?.message || 'unknown error'}`)
    }
  }

  useEffect(()=>{
    if(isOwner){
      fetchDashboardData()
    }
  },[isOwner])

  return (
    <div className='px-4 pt-10 md:px-10 flex-1'>
      <div className='flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
        <Title title="Admin Dashboard" subTitle="Monitor overall platform performance including total cars, bookings, revenue, and recent activities"/>
        <div className='flex flex-wrap gap-3'>
          <button
            onClick={generateSalesReport}
            className='px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 transition'
            type='button'
          >
            Generate Report
          </button>
          <button
            onClick={exportReportAsPdf}
            className='px-4 py-2 bg-primary/80 text-white rounded-md hover:bg-primary transition'
            type='button'
          >
            Export Report PDF
          </button>
        </div>
      </div>

      <div className='grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 my-8 max-w-3xl'>
        {dashboardCards.map((card, index)=>(
          <div key={index} className='flex gap-2 items-center justify-between p-4 rounded-md border border-borderColor'>
            <div>
              <h1 className='text-xs text-gray-500'>{card.title}</h1>
              <p className='text-lg font-semibold'>{card.value}</p>
            </div>
            <div className='flex items-center justify-center w-10 h-10 rounded-full bg-primary/10'>
              <img src={card.icon} alt="" className='h-4 w-4'/>
            </div>
          </div>
        ))}
      </div>


      <div className='flex flex-wrap items-start gap-6 mb-8 w-full'>
        {/* recent booking  */}
        <div className='p-4 md:p-6 border border-borderColor rounded-md max-w-lg w-full'>
          <h1 className='text-lg font-medium'>Recent Bookings</h1>
          <p className='text-gray-500'>Latest customer bookings</p>
          {data.recentBookings.map((booking, index)=>(
            <div key={index} className='mt-4 flex items-center justify-between'>

              <div className='flex items-center gap-2'>
                <div className='hidden md:flex items-center justify-center w-12 h-12 rounded-full bg-primary/10'>
                  <img src={assets.listIconColored} alt="" className='h-5 w-5'/>
                </div>
                <div>
                  <p>{booking.car.brand} {booking.car.model}</p>
                  <p className='text-sm text-gray-500'>{booking.createdAt.split('T')[0]}</p>
                </div>
              </div>

              <div className='flex items-center gap-2 font-medium'>
                <p className='text-sm text-gray-500'>{currency}{booking.price}</p>
                <p className='px-3 py-0.5 border border-borderColor rounded-full text-sm'>{booking.status}</p>
              </div>
            </div>
          ))}
        </div>

        {/* monthly revenue */}
        <div className='p-4 md:p-6 mb-6 border border-borderColor rounded-md w-full md:max-w-xs'>
          <h1 className='text-lg font-medium'>Monthly Revenue</h1>
          <p className='text-gray-500'>Revenue for current month</p>
          <p className='text-3xl mt-6 font-semibold text-primary'>{currency}{data.monthlyRevenue}</p>
        </div>
        
      </div>

      {reportGenerated && (
        <div ref={reportRef} className='space-y-8'>
          <div className='p-6 border border-borderColor rounded-md bg-white w-full'>
            <h2 className='text-xl font-semibold mb-4'>Overall Sales Report</h2>
            <div className='grid sm:grid-cols-2 gap-4 mb-4'>
              <div>
                <p className='text-gray-500'>Total Cars</p>
                <p className='text-lg font-semibold'>{data.totalCars}</p>
              </div>
              <div>
                <p className='text-gray-500'>Total Bookings</p>
                <p className='text-lg font-semibold'>{data.totalBookings}</p>
              </div>
              <div>
                <p className='text-gray-500'>Completed Bookings</p>
                <p className='text-lg font-semibold'>{data.completedBookings}</p>
              </div>
              <div>
                <p className='text-gray-500'>Pending Bookings</p>
                <p className='text-lg font-semibold'>{data.pendingBookings}</p>
              </div>
            </div>

            <div className='grid sm:grid-cols-2 gap-4'>
              <div>
                <p className='text-gray-500'>Monthly Revenue</p>
                <p className='text-2xl font-semibold text-primary'>{currency}{data.monthlyRevenue}</p>
              </div>
              <div>
                <p className='text-gray-500'>Report generated on</p>
                <p className='text-lg'>{new Date().toLocaleDateString()}</p>
              </div>
            </div>
          </div>

          <div className='space-y-6'>
            <div className='overflow-x-auto rounded-md border border-borderColor bg-white'>
              <table className='min-w-full divide-y divide-gray-200'>
                <thead className='bg-gray-50'>
                  <tr>
                    <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>Month</th>
                    <th className='px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500'>Bookings</th>
                    <th className='px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500'>Revenue</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-gray-200'>
                  {data.bookingsByMonth.map((row, idx) => (
                    <tr key={idx}>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-gray-700'>{row.month}</td>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-right text-gray-700'>{row.bookings}</td>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-right text-gray-700'>{currency}{row.revenue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className='overflow-x-auto rounded-md border border-borderColor bg-white'>
              <table className='min-w-full divide-y divide-gray-200'>
                <thead className='bg-gray-50'>
                  <tr>
                    <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>Car</th>
                    <th className='px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500'>Trips</th>
                    <th className='px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500'>Revenue</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-gray-200'>
                  {data.salesByCar.map((row, idx) => (
                    <tr key={idx}>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-gray-700'>{row.car}</td>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-right text-gray-700'>{row.trips}</td>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-right text-gray-700'>{currency}{row.revenue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className='overflow-x-auto rounded-md border border-borderColor bg-white'>
              <table className='min-w-full divide-y divide-gray-200'>
                <thead className='bg-gray-50'>
                  <tr>
                    <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>Category</th>
                    <th className='px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500'>Bookings</th>
                    <th className='px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500'>Revenue</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-gray-200'>
                  {data.categorySales.map((row, idx) => (
                    <tr key={idx}>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-gray-700'>{row.category}</td>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-right text-gray-700'>{row.bookings}</td>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-right text-gray-700'>{currency}{row.revenue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className='overflow-x-auto rounded-md border border-borderColor bg-white'>
              <table className='min-w-full divide-y divide-gray-200'>
                <thead className='bg-gray-50'>
                  <tr>
                    <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>Location</th>
                    <th className='px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500'>Bookings</th>
                    <th className='px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500'>Revenue</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-gray-200'>
                  {data.locationSales.map((row, idx) => (
                    <tr key={idx}>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-gray-700'>{row.location}</td>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-right text-gray-700'>{row.bookings}</td>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-right text-gray-700'>{currency}{row.revenue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className='overflow-x-auto rounded-md border border-borderColor bg-white'>
              <table className='min-w-full divide-y divide-gray-200'>
                <thead className='bg-gray-50'>
                  <tr>
                    <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>Status</th>
                    <th className='px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500'>Bookings</th>
                    <th className='px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500'>Revenue</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-gray-200'>
                  {data.bookingStatusSummary.map((row, idx) => (
                    <tr key={idx}>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-gray-700'>{row.status}</td>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-right text-gray-700'>{row.bookings}</td>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-right text-gray-700'>{currency}{row.revenue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className='overflow-x-auto rounded-md border border-borderColor bg-white'>
              <table className='min-w-full divide-y divide-gray-200'>
                <thead className='bg-gray-50'>
                  <tr>
                    <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>Car</th>
                    <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>Category</th>
                    <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>Location</th>
                    <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>Status</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-gray-200'>
                  {data.availabilitySummary.map((row, idx) => (
                    <tr key={idx}>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-gray-700'>{row.car}</td>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-gray-700'>{row.category}</td>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-gray-700'>{row.location}</td>
                      <td className='px-4 py-3 whitespace-nowrap text-sm text-gray-700'>{row.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default Dashboard
